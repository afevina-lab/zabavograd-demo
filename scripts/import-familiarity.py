#!/usr/bin/env python3
"""Build a reviewed familiarity import candidate from licensed Russian norms.

This command never edits the checked-out library. It emits exact modular
patches, validated candidate modules, coverage reports, and missing-word
proposals into a fresh output directory.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from wordfreq import iter_wordlist, zipf_frequency

ROOT = Path(__file__).resolve().parents[1]
NORARE_VERSION = "v1.0.0"
NORARE_BASE = f"https://raw.githubusercontent.com/concepticon/norare-cldf/{NORARE_VERSION}/cldf"
AOA_PARAMETER = "Miklashevsky-2018-506-AOA_MEAN"
NORARE_AOA_SOURCE = "Miklashevsky, Alex. 2018. Sensorimotor Norms for 506 Russian Nouns. NoRaRe CLDF v1.0.0, CC BY 4.0. https://github.com/concepticon/norare-cldf/tree/v1.0.0"
EXPANDED_AOA_SOURCE = "Grigoriev et al. 2026. Subjective age of acquisition norms for 30,849 Russian words. OSF project 56da9, file AoA_RussianNorms.xlsx; permission to use and publish confirmed by project owner 2026-12-03. https://doi.org/10.3758/s13428-026-03138-2 ; https://osf.io/56da9/"
EXPANDED_AOA_FILE_SHA256 = "6dd2fdcbcade38a823e0ba2f7a8ac92829010edb68c6f9c2c17b7134884a1a02"
EXPANDED_AOA_DOWNLOAD = "https://osf.io/download/e5c3w/"
AOA_SOURCE_INFO = {
    "expanded": {
        "source": EXPANDED_AOA_SOURCE,
        "license": "Use and public distribution rights confirmed by project owner; see AGENTS.md dated 2026-12-03. OSF node has no selected license.",
    },
    "norare": {
        "source": NORARE_AOA_SOURCE,
        "license": "CC BY 4.0",
    },
}
ZIPF_SOURCE = "wordfreq 3.1.1 (Russian, best wordlist; snapshot through 2021), data CC BY-SA 4.0. https://github.com/rspeer/wordfreq"
LICENSE_URLS = {
    "aoa": "https://creativecommons.org/licenses/by/4.0/",
    "zipf": "https://creativecommons.org/licenses/by-sa/4.0/",
}
CYRILLIC = re.compile(r"^[а-яё]+(?:-[а-яё]+)*$", re.IGNORECASE)


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "zabavograd-familiarity-import/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response:
        if response.status != 200:
            raise RuntimeError(f"Download failed: {url} returned HTTP {response.status}")
        return response.read()


def read_csv_bytes(data: bytes) -> list[dict[str, str]]:
    return list(csv.DictReader(io.StringIO(data.decode("utf-8-sig", errors="strict"))))


def read_norare() -> tuple[dict[str, float], dict[str, str]]:
    files = {
        "norare.csv.zip": download(f"{NORARE_BASE}/norare.csv.zip"),
        "glosses.csv": download(f"{NORARE_BASE}/glosses.csv"),
        "variables.csv": download(f"{NORARE_BASE}/variables.csv"),
        "languages.csv": download(f"{NORARE_BASE}/languages.csv"),
    }
    with zipfile.ZipFile(io.BytesIO(files["norare.csv.zip"])) as archive:
        csv_names = [name for name in archive.namelist() if name.lower().endswith(".csv")]
        if len(csv_names) != 1:
            raise RuntimeError(f"Expected one CSV in NoRaRe data archive; found {csv_names}")
        values = read_csv_bytes(archive.read(csv_names[0]))
    glosses = {row.get("ID", ""): row for row in read_csv_bytes(files["glosses.csv"])}
    variables = {row.get("ID", ""): row for row in read_csv_bytes(files["variables.csv"])}
    languages = {row.get("ID", ""): row for row in read_csv_bytes(files["languages.csv"])}
    matching = [row for row in values if row.get("Variable_ID") == AOA_PARAMETER]
    if not matching:
        raise RuntimeError(f"Pinned NoRaRe release has no rows for {AOA_PARAMETER}")
    aoa: dict[str, float] = {}
    duplicates: set[str] = set()
    for row in matching:
        variable = variables.get(row.get("Variable_ID", ""), {})
        language = languages.get(variable.get("Language_ID", ""), {})
        if "russian" not in language.get("Name", "").casefold():
            raise RuntimeError(f"AoA parameter is not explicitly Russian: {variable} / {language}")
        form = glosses.get(row.get("Unit_ID", ""), {}).get("Form", "").strip()
        if not CYRILLIC.fullmatch(form):
            continue
        key = form.casefold()
        try:
            value = float(row["Value"])
        except (KeyError, ValueError):
            continue
        if not math.isfinite(value) or not 1 <= value <= 15:
            continue
        if key in aoa:
            duplicates.add(key)
        else:
            aoa[key] = value
    for key in duplicates:
        del aoa[key]
    if not aoa:
        raise RuntimeError("No valid Russian AoA word rows were parsed from the pinned NoRaRe release")
    digest = hashlib.sha256(files["norare.csv.zip"]).hexdigest()
    return aoa, {"archive_sha256": digest, "source_rows": len(matching), "parsed_unique_words": len(aoa), "ambiguous_word_rows_excluded": len(duplicates)}


def read_expanded_aoa() -> tuple[dict[str, float], dict[str, Any]]:
    payload = download(EXPANDED_AOA_DOWNLOAD)
    digest = hashlib.sha256(payload).hexdigest()
    if digest != EXPANDED_AOA_FILE_SHA256:
        raise RuntimeError(f"Expanded AoA workbook SHA-256 mismatch: expected {EXPANDED_AOA_FILE_SHA256}, got {digest}")
    try:
        from openpyxl import load_workbook
    except ImportError as error:
        raise RuntimeError("Pinned openpyxl dependency is required to read the expanded AoA workbook") from error
    workbook = load_workbook(io.BytesIO(payload), read_only=True, data_only=True)
    try:
        if "norms2" not in workbook.sheetnames:
            raise RuntimeError(f"Expected OSF workbook sheet norms2; found {workbook.sheetnames}")
        sheet = workbook["norms2"]
        header = next(sheet.iter_rows(min_row=1, max_row=1, values_only=True))
        columns = {str(name).strip(): index for index, name in enumerate(header) if name is not None}
        required = {"Word_RUS", "AoA_M"}
        if not required.issubset(columns):
            raise RuntimeError(f"Expanded AoA workbook is missing columns: {sorted(required - columns.keys())}")
        aoa: dict[str, float] = {}
        duplicates: set[str] = set()
        source_rows = 0
        for row in sheet.iter_rows(min_row=2, values_only=True):
            source_rows += 1
            form = row[columns["Word_RUS"]]
            raw_value = row[columns["AoA_M"]]
            if not isinstance(form, str):
                continue
            word = norm(form)
            if not allowed_word(word) or isinstance(raw_value, bool):
                continue
            try:
                value = float(raw_value)
            except (TypeError, ValueError):
                continue
            if not math.isfinite(value) or not 0 <= value <= 20:
                continue
            if word in aoa:
                if not math.isclose(aoa[word], value, rel_tol=0.0, abs_tol=1e-9):
                    duplicates.add(word)
            else:
                aoa[word] = value
        for word in duplicates:
            del aoa[word]
        if source_rows != 30849 or len(aoa) < 30000:
            raise RuntimeError(f"Unexpected expanded AoA workbook row/word count: rows={source_rows}, parsed={len(aoa)}")
        return aoa, {
            "file": "AoA_RussianNorms.xlsx",
            "file_sha256": digest,
            "source_rows": source_rows,
            "parsed_unique_words": len(aoa),
            "ambiguous_word_rows_excluded": len(duplicates),
            "sheet": sheet.title,
            "word_column": "Word_RUS",
            "aoa_column": "AoA_M",
        }
    finally:
        workbook.close()


def merge_aoa_sources(
    expanded: dict[str, float], norare: dict[str, float]
) -> tuple[dict[str, float], dict[str, str]]:
    """Prefer the broad, validated 2026 norms and use NoRaRe as a fallback."""
    combined = dict(norare)
    source_ids = {word: "norare" for word in norare}
    combined.update(expanded)
    source_ids.update({word: "expanded" for word in expanded})
    return combined, source_ids


def load_library() -> dict[str, Any]:
    raw = subprocess.check_output(["node", "scripts/library-source.cjs", "export"], cwd=ROOT)
    return json.loads(raw)


def norm(value: str) -> str:
    return value.strip().casefold()


def allowed_word(value: str) -> bool:
    return bool(CYRILLIC.fullmatch(value))


def component(value: float | None, source: str, license_url: str, **extra: Any) -> dict[str, Any]:
    if value is None:
        return {"status": "unavailable", **extra}
    return {"status": "own_source_value", "value": round(value, 3), "source": source, "license": license_url, **extra}


def aoa_part(value: float | None) -> float | None:
    if value is None:
        return None
    return max(0.0, min(1.0, (12.0 - value) / 10.0)) * 100.0


def zipf_part(value: float | None) -> float | None:
    if value is None:
        return None
    return max(0.0, min(1.0, (value - 2.0) / 4.0)) * 100.0


def familiarity(aoa_value: float | None, zipf_value: float | None) -> float | None:
    if aoa_value is None or zipf_value is None:
        return None
    return round(0.6 * (aoa_part(aoa_value) or 0.0) + 0.4 * (zipf_part(zipf_value) or 0.0), 2)


def source_form_metrics(form: str, aoa: dict[str, float], ambiguous_lemmas: set[str]) -> tuple[float | None, float | None]:
    key = norm(form)
    av = None if key in ambiguous_lemmas else aoa.get(key)
    zv = zipf_frequency(form, "ru", wordlist="best")
    return av, (zv if zv > 0 else None)


def build_form(form: str, entry_id: str, aoa: dict[str, float], aoa_sources: dict[str, str], ambiguous_lemmas: set[str], base_aoa: float | None, base_zipf: float | None) -> dict[str, Any]:
    form_aoa, form_zipf = source_form_metrics(form, aoa, ambiguous_lemmas)
    source_info = AOA_SOURCE_INFO[aoa_sources.get(norm(form), "norare")]
    aoa_metric = component(form_aoa, source_info["source"], source_info["license"], **({"score": round(aoa_part(form_aoa) or 0.0, 2)} if form_aoa is not None else {}))
    zipf_metric = component(form_zipf, ZIPF_SOURCE, LICENSE_URLS["zipf"], **({"score": round(zipf_part(form_zipf) or 0.0, 2)} if form_zipf is not None else {}))
    if form_aoa is None:
        aoa_metric = {"status": "inherited_from_lemma", "entry_id": entry_id, "value": base_aoa}
    if form_zipf is None:
        zipf_metric = {"status": "inherited_from_lemma", "entry_id": entry_id, "value": base_zipf}
    return {"aoa": aoa_metric, "zipf": zipf_metric, "familiarity_score": familiarity(form_aoa, form_zipf)}


def library_metrics(db: dict[str, Any], aoa: dict[str, float], aoa_sources: dict[str, str]) -> tuple[list[dict[str, Any]], dict[str, Any], set[str]]:
    entries = [e for e in db["entries"] if e.get("language") == "ru" and e.get("kind") == "word" and allowed_word(e.get("lemma", ""))]
    by_lemma: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for entry in entries:
        by_lemma[norm(entry["lemma"])].append(entry)
    ambiguous = {key for key, rows in by_lemma.items() if len(rows) > 1}
    operations: list[dict[str, Any]] = []
    counts = Counter()
    aoa_band_counts = Counter()
    for entry in entries:
        lemma = entry["lemma"]
        key = norm(lemma)
        av = None if key in ambiguous else aoa.get(key)
        zv_raw = zipf_frequency(lemma, "ru", wordlist="best")
        zv = zv_raw if zv_raw > 0 else None
        if av is not None:
            counts["aoa"] += 1
            for age in (3, 5, 7, 12):
                if av <= age:
                    aoa_band_counts[str(age)] += 1
        if zv is not None:
            counts["zipf"] += 1
        score = familiarity(av, zv)
        if score is not None:
            counts["composite"] += 1
        forms: dict[str, Any] = {}
        morphology = entry.get("morphology", {})
        data = morphology.get("data", {}) if isinstance(morphology, dict) else {}
        for field in ("plural_nominative", "diminutive"):
            form = data.get(field) if isinstance(data, dict) else None
            if isinstance(form, str) and form.strip() and allowed_word(form.strip()):
                forms[field] = build_form(form.strip(), entry["id"], aoa, aoa_sources, ambiguous, av, zv)
                counts[f"form_{field}"] += 1
                if forms[field]["aoa"]["status"] == "own_source_value":
                    counts[f"form_{field}_own_aoa"] += 1
                if forms[field]["zipf"]["status"] == "own_source_value":
                    counts[f"form_{field}_own_zipf"] += 1
        bands = {f"up_to_{age}_years": (None if score is None else av <= age) for age in (3, 5, 7, 12)}
        bands["unrestricted"] = True
        value = {
            "schema_version": 1,
            "status": "suggested_external_norms",
            "familiarity_score": score,
            "components": {
                "aoa": component(av, AOA_SOURCE_INFO[aoa_sources.get(key, "norare")]["source"], AOA_SOURCE_INFO[aoa_sources.get(key, "norare")]["license"], **({"score": round(aoa_part(av) or 0.0, 2)} if av is not None else {})),
                "zipf": component(zv, ZIPF_SOURCE, LICENSE_URLS["zipf"], **({"score": round(zipf_part(zv) or 0.0, 2)} if zv is not None else {})),
            },
            "age_bands": bands,
            "forms": forms,
        }
        if av is None and key in ambiguous:
            value["components"]["aoa"] = {"status": "ambiguous_lemma_not_matched", "entry_ids": sorted(x["id"] for x in by_lemma[key])}
        old = entry.get("selection", {}).get("familiarity")
        if old is None and (av is not None or zv is not None or forms):
            operations.append({"id": entry["id"], "path": "/selection/familiarity", "expect": {"exists": False}, "value": value})
        elif isinstance(old, dict) and old.get("status") == "suggested_external_norms" and old != value:
            operations.append({"id": entry["id"], "path": "/selection/familiarity", "expect": {"exists": True, "value": old}, "value": value})
        current_weight = entry.get("selection", {}).get("base_weight")
        # Continue updating the external norms independently of teaching priorities.
        priority = entry.get("selection", {}).get("child_priority") or {}
        if priority.get("method") in ("preschool_object_review", "speech_style") and current_weight:
            counts["child_priority_retained"] += 1
        elif score is not None and score > 0 and current_weight != score:
            operations.append({"id": entry["id"], "path": "/selection/base_weight", "expect": {"exists": True, "value": current_weight}, "value": score})
            counts["base_weight_replaced"] += 1
    summary = {"russian_word_entries": len(entries), "duplicate_lemma_groups_excluded_from_aoa": len(ambiguous), "coverage_counts": dict(counts), "aoa_cumulative_bands": {f"up_to_{age}_years": aoa_band_counts[str(age)] for age in (3, 5, 7, 12)}, "unrestricted_level": len(entries), "unscored_combined_score": len(entries) - counts["composite"], "fallback_priority_retained": len(entries) - counts["composite"]}
    return operations, summary, set(by_lemma)


def build_missing_words(db: dict[str, Any], aoa: dict[str, float], present: set[str]) -> list[dict[str, Any]]:
    candidates: dict[str, dict[str, Any]] = {}
    for word, av in aoa.items():
        if av <= 6 and word not in present:
            zv = zipf_frequency(word, "ru", wordlist="best")
            candidates[word] = {"word": word, "aoa": av, "zipf": zv if zv > 0 else None}
    for word in iter_wordlist("ru", wordlist="large"):
        if not allowed_word(word):
            continue
        zv = zipf_frequency(word, "ru", wordlist="large")
        if zv < 4.0:
            break
        key = norm(word)
        if key in present:
            continue
        row = candidates.setdefault(key, {"word": word, "aoa": aoa.get(key), "zipf": zv})
        row["zipf"] = zv
        if row.get("aoa") is not None:
            row["reason"] = "AoA<=6 and Zipf>=4"
        else:
            row["reason"] = "Zipf>=4"
    for row in candidates.values():
        if "reason" not in row:
            row["reason"] = "AoA<=6"
    return sorted(candidates.values(), key=lambda row: (-(row.get("zipf") or 0), row["aoa"] or 99, row["word"]))


def _request_bytes(request: dict[str, Any]) -> int:
    return len((json.dumps(request, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))


def _split_operations(operations: list[dict[str, Any]], source_sha256: str) -> list[list[dict[str, Any]]]:
    """Pack requests close to the modular API's 30-operation and 64 KiB limits."""
    batches: list[list[dict[str, Any]]] = []
    current: list[dict[str, Any]] = []
    for operation in operations:
        candidate = [*current, operation]
        request = {"version": 1, "mode": "preview", "source_sha256": source_sha256, "operations": candidate}
        if current and (len(candidate) > 30 or _request_bytes(request) > 48 * 1024):
            batches.append(current)
            current = [operation]
        else:
            current = candidate
    if current:
        batches.append(current)
    return batches


def _run_modular_request(source: Path, request_path: Path, output: Path) -> dict[str, Any]:
    process = subprocess.run(
        ["node", "scripts/library-modular-request.cjs", str(source), str(request_path), str(output)],
        cwd=ROOT, text=True, capture_output=True,
    )
    if process.returncode:
        message = process.stderr or process.stdout or f"modular request failed with exit code {process.returncode}"
        if any(marker in message for marker in ("Request too large", "Result too large", "operations required")):
            raise OverflowError(message)
        raise RuntimeError(message)
    return json.loads((output / "result.json").read_text(encoding="utf-8"))


def run_candidate_pipeline(operations: list[dict[str, Any]], out: Path) -> dict[str, Any]:
    modules = ROOT / "outputs" / "library-modules"
    current = out / "candidate-source"
    shutil.copytree(modules, current)
    packages = out / "batches"
    packages.mkdir()
    source_sha = json.loads(subprocess.check_output(
        ["node", "scripts/library-store.cjs", "inspect", str(current)], cwd=ROOT
    ))["source_sha256"]
    summaries: list[dict[str, Any]] = []
    next_batch_number = 1

    def apply_batch(batch: list[dict[str, Any]]) -> None:
        nonlocal source_sha, next_batch_number
        attempt_dir = Path(tempfile.mkdtemp(prefix=".attempt-", dir=packages))
        try:
            request = {"version": 1, "mode": "preview", "source_sha256": source_sha, "operations": batch}
            preview_request = attempt_dir / "request-preview.json"
            preview_request.write_text(json.dumps(request, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            preview_result = _run_modular_request(current, preview_request, attempt_dir / "preview")
            candidate_request = {**request, "mode": "candidate", "preview_sha256": preview_result["preview_sha256"]}
            candidate_path = attempt_dir / "request-candidate.json"
            candidate_path.write_text(json.dumps(candidate_request, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            candidate_result = _run_modular_request(current, candidate_path, attempt_dir / "validated-candidate")
            delta = attempt_dir / "validated-candidate" / "delta"
            for relative in candidate_result["bundle"]["changed_files"]:
                src, dst = delta / relative, current / relative
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dst)
            shutil.copy2(delta / "manifest.json", current / "manifest.json")
            summary = {
                "batch": next_batch_number,
                "operations": len(batch),
                "source_sha256": source_sha,
                "preview_sha256": preview_result["preview_sha256"],
                "result_source_sha256": candidate_result["result_source_sha256"],
                "changed_files": candidate_result["bundle"]["changed_files"],
            }
            final_dir = packages / f"batch-{next_batch_number:03d}"
            attempt_dir.rename(final_dir)
            summaries.append(summary)
            source_sha = candidate_result["result_source_sha256"]
            next_batch_number += 1
        except OverflowError:
            shutil.rmtree(attempt_dir, ignore_errors=True)
            if len(batch) <= 1:
                raise
            midpoint = len(batch) // 2
            apply_batch(batch[:midpoint])
            apply_batch(batch[midpoint:])
        except Exception:
            shutil.rmtree(attempt_dir, ignore_errors=True)
            raise

    for batch in _split_operations(operations, source_sha):
        apply_batch(batch)
    final = json.loads(subprocess.check_output(
        ["node", "scripts/library-store.cjs", "inspect", str(current)], cwd=ROOT
    ))
    if final["source_sha256"] != source_sha:
        raise RuntimeError("Final candidate fingerprint differs from the last validated batch")
    return {
        "batches": summaries,
        "final_candidate_source_sha256": final["source_sha256"],
        "candidate_entries": final["entries"],
        "patch_operations": len(operations),
        "batch_strategy": "greedy <=30 operations and <=48 KiB; oversized previews split automatically",
    }


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    columns = ["word", "aoa", "zipf", "reason"]
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    out = args.output.resolve()
    if out.exists():
        raise SystemExit(f"Output directory already exists: {out}")
    out.mkdir(parents=True)
    db = load_library()
    expanded_aoa, expanded_meta = read_expanded_aoa()
    norare, norare_meta = read_norare()
    aoa, aoa_sources = merge_aoa_sources(expanded_aoa, norare)
    aoa_meta = {"expanded": expanded_meta, "norare": norare_meta, "merged_unique_words": len(aoa)}
    operations, coverage, present = library_metrics(db, aoa, aoa_sources)
    missing = build_missing_words(db, aoa, present)
    package_summary = run_candidate_pipeline(operations, out)
    report = {
        "report_version": 1,
        "created_from_source": "validated modular candidate is applied to feat/ru-word-familiarity-import; this job does not publish the website",
        "library_source_sha256": json.loads(subprocess.check_output(["node", "scripts/library-store.cjs", "inspect", str(ROOT / "outputs" / "library-modules")], cwd=ROOT))["source_sha256"],
        "aoa_sources": {"preferred": {"dataset": EXPANDED_AOA_SOURCE, "download_url": EXPANDED_AOA_DOWNLOAD, "rights": AOA_SOURCE_INFO["expanded"]["license"], **expanded_meta}, "fallback": {"dataset": NORARE_AOA_SOURCE, "dataset_url": "https://github.com/concepticon/norare-cldf/tree/v1.0.0/cldf", "license": "CC BY 4.0", "license_url": LICENSE_URLS["aoa"], **norare_meta}, "merged_unique_words": len(aoa)},
        "zipf_source": {"dataset": ZIPF_SOURCE, "package_version": "3.1.1", "license": "CC BY-SA 4.0", "license_url": LICENSE_URLS["zipf"]},
        "formula": {"A": "clamp((12 - AoA) / 10) * 100", "F": "clamp((Zipf - 2) / 4) * 100", "familiarity": "A * 0.60 + F * 0.40", "clamp": "max(0, min(1, x))", "minimum_components_required": "both AoA and Zipf; missing values are not reweighted"},
        "age_levels": ["AoA <= 3", "AoA <= 5, cumulative", "AoA <= 7, cumulative", "AoA <= 12, cumulative", "unrestricted"],
        "coverage": coverage,
        "weight_migration": {"records_total": len(db["entries"]), "records_with_combined_score": coverage["coverage_counts"].get("composite", 0), "records_without_combined_score": len(db["entries"]) - coverage["coverage_counts"].get("composite", 0), "unscored_base_weights_retained": True},
        "missing_candidates": {"count": len(missing), "zipf_at_least_4_or_aoa_at_most_6": True, "added_to_library": False},
        "review_policy": "All imported scores remain suggested external norms. Ambiguous identical lemmas are excluded from AoA matching. A combined score replaces base_weight only when both AoA and Zipf exist; without the pair, familiarity and age bands stay blank and the previous base_weight remains a fallback priority. task_overrides are preserved.",
        "candidate_package": package_summary,
    }
    (out / "coverage-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    lines = ["# Отчёт покрытия знакомости", "", f"Исходная библиотека: `{report['library_source_sha256']}`", "", "## Данные", f"- AoA: {expanded_meta['parsed_unique_words']} однозначных слов из OSF 56da9 (AoA_RussianNorms.xlsx; права использования и публикации подтверждены владельцем проекта) + {norare_meta['parsed_unique_words']} из NoRaRe v1.0.0 как резерв.", "- Zipf: wordfreq 3.1.1, CC BY-SA 4.0; снимок частотности охватывает корпусные источники примерно до 2021 года.", "- Итоговая оценка рассчитывается только при наличии обеих компонент; пропуски не перенормируются.", "", "## Покрытие", f"- Русских словарных записей: {coverage['russian_word_entries']}.", f"- Собственный AoA: {coverage['coverage_counts'].get('aoa', 0)}.", f"- Собственный Zipf: {coverage['coverage_counts'].get('zipf', 0)}.", f"- Итоговая оценка AoA + Zipf: {coverage['coverage_counts'].get('composite', 0)}.", f"- Всего записей библиотеки: {len(db['entries'])}; без пары: {len(db['entries']) - coverage['coverage_counts'].get('composite', 0)}.", f"- Слова-кандидаты, отсутствующие в библиотеке: {len(missing)}.", "", "Оценки импортируются только как предложения. Для записей с обеими компонентами `base_weight` заменён знакомостью; без пары знакомость и возрастные отметки пусты, а прежний приоритет оставлен резервным. `task_overrides` сохранены."]
    (out / "coverage-report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    write_csv(out / "missing-words.csv", missing)
    (out / "missing-words.json").write_text(json.dumps(missing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out / "import-operations.json").write_text(json.dumps({"version": 1, "operations": operations}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": "validated_candidates_ready", "output": str(out), "coverage": coverage, "missing_candidates": len(missing), "candidate": package_summary}, ensure_ascii=False))


if __name__ == "__main__":
    main()

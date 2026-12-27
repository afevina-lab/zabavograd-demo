import type {geometryRules} from './settings/attributes.ts';
import type {ExercisePresentation} from './settings/format-registry.ts';
import type {Mechanic,SoundSchemeVariant} from './material-types.ts';
export type {Mechanic,Display,Exercise} from './material-types.ts';
export type ExerciseOptions={geometry?:keyof typeof geometryRules;task:string;game:Mechanic;sourceId?:string;level?:SoundSchemeVariant;singlePosition?:boolean;place?:'start'|'middle'|'end';sound?:string;target?:string;includeIotated?:boolean;includePlural?:boolean;genderDisplay?:'gender'|'possessive';presentation?:ExercisePresentation;reverse?:boolean;language?:'en'|'fr'|'de'|'es';article?:boolean;from?:number;limit?:number;limitManual?:boolean;quantityPictures?:boolean;heterogeneous?:boolean;captions?:boolean;seed?:number};
export type ExerciseTask={id:string;module:string;category:string;title:string;games:Mechanic[];status:'available'|'planned'|'disabled';requires:string[];materialParameters:string[];assignmentParameters:string[];displayParameters:string[];presentations:ExercisePresentation[];answerCheck:'explicit-target';};

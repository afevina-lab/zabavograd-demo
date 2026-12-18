import type {SettingsSlots} from '../visual/compositions/SettingsLayout.tsx';
import type {ReactNode} from 'react';
import {MaterialSettingsShell} from './MaterialSettingsShell.tsx';
export type ExplicitSettingsSlots=Pick<SettingsSlots,'conditionTarget'|'materialLearning'>&{clearTask?:()=>void;sample?:ReactNode;taskSearch?:ReactNode;body?:ReactNode;primary?:ReactNode;secondary?:ReactNode;material?:ReactNode;exclusions?:ReactNode;task?:ReactNode;rules?:ReactNode;appearance:ReactNode;footer:ReactNode;intro?:ReactNode;supplementary?:ReactNode;contentClassName?:string;contentAs?:'main'|'div'|'aside'|'section'};
export function SettingsGroup({disabled,children}:{disabled:boolean;children:ReactNode}){return disabled?<fieldset className="v-settings-fieldset setup-section-fieldset" disabled>{children}</fieldset>:<>{children}</>}
/** All games use the same shell; this adapter only preserves classes during CSS migration. */
export function SettingsWindow({game,layout}:{game:string;layout:ExplicitSettingsSlots}){
 return <MaterialSettingsShell conditionTarget={layout.conditionTarget} materialLearning={layout.materialLearning} taskSearch={layout.taskSearch} title={game} contentAs={layout.contentAs} contentClassName={layout.contentClassName} leading={layout.intro} exclusions={layout.exclusions} material={layout.material} task={layout.task} rules={layout.rules} body={layout.body} primary={layout.primary} secondary={layout.secondary} appearance={layout.appearance} footer={layout.footer} supplementary={layout.supplementary}
  clearTask={layout.clearTask} sample={layout.sample}
 />;
}



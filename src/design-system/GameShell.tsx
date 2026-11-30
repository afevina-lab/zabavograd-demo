import type {HTMLAttributes,ReactNode,Ref} from 'react';
import {themeAttributes,type ThemeId} from './themes.ts';
import {visualThemeVars} from '../visual/foundation/visualThemeVars.ts';
import {Scenery} from './Scenery.tsx';
import {SceneCamera} from '../visual/compositions/SceneCamera.tsx';

/** Visual ownership only: engines supply state, content and actions. */
export function GameScreen({theme,active=false,className='',...props}:HTMLAttributes<HTMLDivElement>&{theme:ThemeId;active?:boolean;ref?:Ref<HTMLDivElement>}){
 return <div {...props} {...themeAttributes(theme)} className={`app v-root v-game-screen ${className} ${active?'game-active':''}`} style={{...visualThemeVars(theme,import.meta.env.BASE_URL),...props.style}}/>;
}
export function GameStage({theme,celebrate=false,cameraRef,overlay,children,className='',...props}:HTMLAttributes<HTMLDivElement>&{theme:ThemeId;celebrate?:boolean;cameraRef?:Ref<HTMLDivElement>;overlay?:ReactNode;ref?:Ref<HTMLDivElement>}){
 const content=<><Scenery theme={theme} celebrate={celebrate}/>{children}</>;
 return <div {...props} className={`v-live-stage stage ${className}`}>{cameraRef?<SceneCamera className="zg-scene-camera" ref={cameraRef}>{content}</SceneCamera>:content}{overlay}</div>;
}

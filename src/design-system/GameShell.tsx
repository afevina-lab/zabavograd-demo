import {PlayScene,useSceneBackdrop,type usePlayScene} from '../phaser/PlayScene.tsx';
import type {HTMLAttributes,ReactNode,Ref} from 'react';
import {themeAttributes,type ThemeId} from './themes.ts';
import {visualThemeVars} from '../visual/foundation/visualThemeVars.ts';
import {Scenery} from './Scenery.tsx';
import {SceneCamera} from '../visual/compositions/SceneCamera.tsx';

/** Visual ownership only: engines supply state, content and actions. */
export function GameScreen({theme,active=false,className='',...props}:HTMLAttributes<HTMLDivElement>&{theme:ThemeId;active?:boolean;ref?:Ref<HTMLDivElement>}){
 return <div {...props} {...themeAttributes(theme)} className={`app v-root v-game-screen ${className} ${active?'game-active':''}`} style={{...visualThemeVars(theme,import.meta.env.BASE_URL),...props.style}}/>;
}
export function GameStage({runtime,theme,celebrate=false,phaserBackground=false,cameraRef,overlay,children,className='',...props}:HTMLAttributes<HTMLDivElement>&{runtime?:ReturnType<typeof usePlayScene>;theme:ThemeId;celebrate?:boolean;phaserBackground?:boolean;cameraRef?:Ref<HTMLDivElement>;overlay?:ReactNode;ref?:Ref<HTMLDivElement>}){
 const backdrop=useSceneBackdrop(theme);
 const sceneBackdrop=runtime&&phaserBackground?backdrop:undefined;
 if(runtime&&sceneBackdrop)runtime.celebrating=celebrate;
 const field=cameraRef?<SceneCamera className="zg-scene-camera" ref={cameraRef}>{children}</SceneCamera>:children;
 return <div {...props} className={`v-live-stage stage ${className}`} data-phaser-background={!!sceneBackdrop||undefined}>{!sceneBackdrop&&<Scenery theme={theme} celebrate={celebrate}/>}{runtime?<PlayScene runtime={runtime} backdrop={sceneBackdrop}>{field}</PlayScene>:field}{overlay}</div>;
}

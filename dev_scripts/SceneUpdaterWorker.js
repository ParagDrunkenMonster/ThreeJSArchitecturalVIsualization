'use strict';


var currLoadingScene = null;
var loadSceneQueue = null;

function checkLoad()   {
   if (currLoadingScene)    {
       if (currLoadingScene.isSceneLoaded())   {

           for (var i = 0; i < loadSceneQueue.length; i++)  {
               var sceneName = loadSceneQueue[i].getSceneName();

               if (sceneList[sceneName] && sceneList[sceneName].loaded == true)   {
                   loadSceneQueue[i].loadScene(meshList);
                   loadSceneQueue.splice(i, 1);
               }
           }

            if (loadSceneQueue.length > 0)    {
              currLoadingScene = loadSceneQueue[0];
              //console.log('Loading scene : ' + currLoadingScene.getSceneName());
              currLoadingScene.loadScene(meshList);
              loadSceneQueue.splice(0, 1);
            }
            else {
              currLoadingScene = null;
            }
       }
   }

   setTimeout("checkLoad()",500);
}

function onmessage(e) {
   if (e['projectData'])    {
       currLoadingScene = (e['projectData'])['currLoadingScene'];
       loadSceneQueue = (e['projectData'])['loadSceneQueue'];
   }

}

self.testFun = function(e)  {
    
}

this.addEventListener('onmessage', onmessage, false);

checkLoad();


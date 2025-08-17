'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempCannonVec1 = new CANNON.Vec3();
    var tempCannonVec2 = new CANNON.Vec3();
    var tempRayCastResult = new CANNON.RaycastResult();

    SmartVizX.Project = function(rootNode, phWorld, onSceneLoaded, szLoad)   {
        var self = this;
        var rootSceneNode = rootNode;
        var physicsWorld = phWorld;
        var onSceneLoaded = onSceneLoaded;
        var projectName;
        var meshList = {};
        var materialList = {};
        var bundledTextureList = {};
        var sceneList = {};
        var requiredTexFileQueue = [];
        var mainSceneXMLNode;
        var mainSceneInstancesData;
        var mainSceneInstance;
        var imageManager;
        var materialManager;
        var meshManager;
        var debugLine = null;
        var settings = null;
        var currLoadingScene = [];
        var loadSceneQueue = [];
        var loadSceneData = {};
        var scenesBasedOnTypeName = {};
        var checkLoadWorker = null;
        var mainDataBundleName = 'MainScene.sz';
        var assetBasedOnBundle = {};
        var szLoader = szLoad;
        var loadingCallbackID;
        var maxScenesToBatchLoad = 1;
        var textureBatchingStarted = false;

        this.loadFile = function()   {

            if (SmartVizX.Settings.loadFromBundle && (szLoader == undefined || szLoader == null))  {
                szLoader = new SmartVizX.SZLoader();
            }

            if (SmartVizX.Settings.loadFromBundle === false)    {
                szLoader = null;
            }

            imageManager = new SmartVizX.ImageManager(szLoader);
            materialManager = new SmartVizX.MaterialManager(imageManager, szLoader);
            meshManager = new SmartVizX.MeshManager(szLoader);

            if (szLoader)   {
                szLoader.setRequestNewBundleToLoad(getNewBundleToLoad);

                szLoader.load(SmartVizX.Settings.mediaPath + mainDataBundleName, function(url, data)
                {
                    szLoader.loadFile(url, 'project.sproj', function(data, fileID)
                        {
                            onFileLoaded(data);
                        }, function(err, fileID)
                        {
                            console.log(err);
                        }, 1);

                    }, function(url, err)
                    {
                        console.log(errorstr)
                    });
            }
            else {
                var httpFileLoader = new SmartVizX.HttpFileLoader(SmartVizX.Settings.mediaPath + 'project.sproj', onFileLoaded, function(err)   {
                    console.log(err);
                }, 1); //1 xml file
                httpFileLoader.loadFile();
            }
       }

       this.loadSceneInstance = function(sceneInstanceData)    {
           if (sceneInstanceData)   {
               var sceneInstanceName = sceneInstanceData.name;
               //var data {name:instanceName, sceneName:sceneName, position:pos, rotation:rot, scale:scale, visible:visible};
                var sceneData = sceneList[sceneInstanceData.sceneName];
                var xmlSceneNode = sceneData.xmlSceneNode;
                if (xmlSceneNode)    {
                    var newSceneInstance = new SmartVizX.Scene(self, xmlSceneNode, sceneInstanceData, meshManager, materialManager, imageManager, physicsWorld, onSceneLoadedInternal, szLoader);
                    if (scenesBasedOnTypeName[newSceneInstance.getSceneTypeName()] == undefined)    {
                        scenesBasedOnTypeName[newSceneInstance.getSceneTypeName()] = [];
                    }

                    scenesBasedOnTypeName[newSceneInstance.getSceneTypeName()].push(newSceneInstance);

                    //console.log("Scene Loaded : " + newSceneInstance.getSceneInstanceName());

                    //-----

                    var scnData = sceneList[newSceneInstance.getSceneName()];
                    if (scnData && scnData.loaded)   {
                        newSceneInstance.loadScene(meshList, materialList);
                        var remInd = loadSceneQueue.indexOf(newSceneInstance.getSceneName());
                        if (remInd >= 0)    {
                            loadSceneQueue.splice(remInd, 1);
                        }
                        var loadScnDat = loadSceneData[newSceneInstance.getSceneName()];
                        if (loadScnDat) {
                            for (var s = 0; s < loadScnDat.length; s++) {
                                loadScnDat[s].loadScene(meshList, materialList);
                            }

                            delete loadSceneData[newSceneInstance.getSceneName()];
                        }
                    }
                    else {
                        var loadScnDat = loadSceneData[newSceneInstance.getSceneName()];
                        if (loadScnDat == undefined)    {
                            loadSceneData[newSceneInstance.getSceneName()] = [];
                        }

                        loadSceneData[newSceneInstance.getSceneName()].push(newSceneInstance);
                        if (loadSceneQueue.indexOf(newSceneInstance.getSceneName()) < 0)    {
                            loadSceneQueue.push(newSceneInstance.getSceneName());
                            //console.log('Load Scene queue :' + newSceneInstance.getSceneName());
                        }
                    }

                    return newSceneInstance;
                }
            }

            return null;
       }

       this.getAllScenesByTypeName = function(sceneTypeName)    {
           return scenesBasedOnTypeName[sceneTypeName];
       }

       this.allScenesLoaded = function()    {
           return (currLoadingScene == null || currLoadingScene == undefined || currLoadingScene.length == 0) && loadSceneQueue.length == 0;
       }

       function itemMoveToFront(array, index) {
           var item = array[index];
           array.splice(index, 1);
           array.splice(0, 0, item);
       }

       this.prioritizeLoading = function(scene, lowPrioType)   {
           /*console.log('Scenes before prioritizing : ================================================');

           for (var i = 0; i < loadSceneQueue.length; i++)  {
               console.log(loadSceneQueue[i]);
           }

           console.log('================================================');*/
            var len = currLoadingScene.length;
            while (currLoadingScene && len > 0)    {
                loadSceneQueue.splice(0, 0, currLoadingScene[len-1]);
                var loadScnDat = loadSceneData[currLoadingScene[len-1]];
                if (loadScnDat && loadScnDat.length > 0) {
                    loadScnDat[0].setPauseLoading(true);
                }
                currLoadingScene.pop();
                len = currLoadingScene.length;
            }

           var scenesList = addChildScenesRecursively(scene, lowPrioType);
           var sceneCount = scenesList.length;
           var bundlesList = [];

           for (var i = sceneCount - 1; i >= 0; i--) {
               var ind = loadSceneQueue.indexOf(scenesList[i].getSceneName());
               if (ind > 0) {
                   var temp = loadSceneQueue[ind];
                   loadSceneQueue.splice(ind, 1);
                   loadSceneQueue.splice(0, 0, temp);
                   imageManager.moveLoadingPriorityToTop(scenesList[i].getAllRequiredTextureFiles());
                   if (scenesList[i].getContainer() && scenesList[i].getContainer() != '')    {
                       bundlesList.push(SmartVizX.Settings.mediaPath + scenesList[i].getContainer());
                   }
               }
           }

           if (szLoader && bundlesList.length > 0)    {
               szLoader.prioritizeLoadingIfInQueue(bundlesList);
           }

           /*console.log('Scenes after prioritizing : ================================================');

           for (var i = 0; i < loadSceneQueue.length; i++)  {
               console.log(loadSceneQueue[i]);
           }

           console.log('================================================');*/
       }

       function addChildScenesRecursively(rootScene, lowPrioType) {
           var sortedSceneList = [];
           var newList = [];
           var sceneNameList = [];
           var lowPrioSceneList = [];
           var lowPrioSceneNameList = [];

           newList.push(rootScene);
           sceneNameList.push(rootScene.getSceneName());

           while(newList.length != 0)   {
               var currNode = newList[0];
               newList.splice(0, 1);
               sceneNameList.splice(0, 1);

               sortedSceneList.push(currNode);

               var currChilds = currNode.getAllChildScenes();
               if (currChilds && currChilds.length > 0) {
                   var currChildCount = currChilds.length;
                   for (var c = 0; c < currChildCount; c++) {
                       if (isLowPrioType(currChilds[c], lowPrioType) === false)  {
                           if (sceneNameList.indexOf(currChilds[c].getSceneName()) < 0)  {
                               newList.push(currChilds[c]);
                               sceneNameList.push(currChilds[c].getSceneName());
                           }
                       }
                       else {
                           if (lowPrioSceneNameList.indexOf(currChilds[c].getSceneName()) < 0)  {
                               lowPrioSceneList.push(currChilds[c]);
                               lowPrioSceneNameList.push(currChilds[c].getSceneName());
                           }
                       }
                   }
               }
           }

           var lowPrioCount = lowPrioSceneList.length;
           for (var i = 0; i < lowPrioCount; i++)   {
               var sortedLowPrioScenes = addChildScenesRecursively(lowPrioSceneList[i], lowPrioType);
               if (sortedLowPrioScenes && sortedLowPrioScenes.length > 0)   {
                   sortedSceneList = sortedSceneList.concat(sortedLowPrioScenes);
               }
           }

           return sortedSceneList;
       }

       function isLowPrioType(scene, lowPrioType)  {
           if (lowPrioType) {
               var count = lowPrioType.length;
               for (var i = 0; i < count; i++)  {
                   if (scene.getSceneTypeName() == SmartVizX.ApplicationSceneData.getSceneNameByID(lowPrioType[i]))    {
                       return true;
                   }
               }
           }

           return false;
       }

       this.update = function(delta_time)   {
           if (mainSceneInstance)   {
               mainSceneInstance.update(delta_time);
           }
       }

       this.setSceneBatchLoadSize = function(size)   {
           maxScenesToBatchLoad = size
       }

       this.startBatchingTextures = function()  {
           if (textureBatchingStarted === false)    {
               imageManager.addAllProjectImages(requiredTexFileQueue);
               textureBatchingStarted = true;
           }
       }

       function loaderUpdate()  {
           if (mainSceneInstance)   {
               loaderUpdateImpl();
               imageManager.loaderUpdate();
           }
       }

       function loaderUpdateImpl()  {
           if ((currLoadingScene && currLoadingScene.length > 0) || (loadSceneQueue && loadSceneQueue.length > 0))    {
               var currScnCount = currLoadingScene.length;
               var newCurrLoadingScene = [];
               for (var s = 0; s < currScnCount; s++)   {
                   var sceneName = currLoadingScene[s];
                   var scnData = sceneList[sceneName];
                   if (!scnData || scnData.loaded === false)   {
                       newCurrLoadingScene.push(currLoadingScene[s]);
                   }
               }

               for (var s = newCurrLoadingScene.length; s < maxScenesToBatchLoad; s++)   {
                   if (loadSceneQueue.length > 0)   {
                       newCurrLoadingScene.push(loadSceneQueue[0]);
                       var loadScnDat = loadSceneData[loadSceneQueue[0]];
                       if (loadScnDat && loadScnDat.length > 0) {
                           //console.log('Load Scene queue :' + loadSceneQueue[0]);
                           loadScnDat[0].loadScene(meshList, materialList);
                       }
                       loadSceneQueue.splice(0, 1);
                   }
                   else {
                       break;
                   }
               }

               currLoadingScene = newCurrLoadingScene;
           }
           else {
               if (szLoader && loadSceneQueue.length === 0 && szLoader.anythingPending() === false)  {
                   szLoader.dispose();
                   szLoader = null;
                   clearInterval(loadingCallbackID);
               }
           }

           if (mainSceneInstance)   {
               if (mainSceneInstance.getSceneLoadedCalled() === false && mainSceneInstance.isSceneLoaded())   {
                   onSceneLoadedInternal(mainSceneInstance);
                   mainSceneInstance.setSceneLoadedCalled(true);
               }
               mainSceneInstance.checkLoading();
           }
       }

       function getNewBundleToLoad() {
           var returnValue = null;
           for (var i = 0; i < loadSceneQueue.length; i++)    {
               var scnDat = sceneList[loadSceneQueue[i]];
               if (scnDat.loaded === false && scnDat.container && szLoader.isLoadedOrInLoadingQueue(SmartVizX.Settings.mediaPath + scnDat.container) === false)   {
                   returnValue = SmartVizX.Settings.mediaPath + scnDat.container;
                   break;
               }
           }
           return returnValue;
       }

       this.rayCast = function(rayPosition, rayDir, outResult)  {
           var maxRayCastDist = 1000; //set to somewhere

           tempCannonVec1.copy(rayPosition);
           tempCannonVec2.copy(rayDir);

           tempCannonVec2 = tempCannonVec2.scale(maxRayCastDist);
           tempCannonVec2 = tempCannonVec2.vadd(tempCannonVec1);

           if (SmartVizX.Settings.enableDebugRays)  {
               createDebugRay(tempCannonVec1, tempCannonVec2);
           }

           tempCannonVec1.copy(rayPosition);
           var hitData = physicsWorld.raycastClosest(tempCannonVec1, tempCannonVec2, {skipBackfaces:true}, tempRayCastResult);
           if (hitData && tempRayCastResult) {

               if (tempRayCastResult.body)    {
                   outResult['scene'] = tempRayCastResult.body.containerScene;
                   outResult['sceneNode'] = tempRayCastResult.body.containerSceneNode;

                   tempCannonVec2.copy(rayDir);
                   tempCannonVec2 = tempCannonVec2.scale(tempRayCastResult.distance);

                   tempCannonVec1.copy(rayPosition);
                   tempCannonVec2 = tempCannonVec2.vadd(tempCannonVec1);
                   tempVec1.copy(tempCannonVec2);
                   outResult['position'] = tempVec1;

                   return true;
               }
           }
           return false;
       }

       this.getMainScene = function()  {
           return mainSceneInstance;
       }

       this.getMesh = function(meshName)    {
           return meshManager.getMesh(meshName);
       }

       this.getImage = function(imageFileName)  {
           return imageManager.getImage(imageFileName);
       }

       this.loadImage = function(imageFileName, onImageLoaded, onImageLoadFailed, userData) {
           imageManager.loadImage(SmartVizX.Settings.textureFilePath + imageFileName, onImageLoaded, onImageLoadFailed, userData);
       }

       this.getSettings = function()    {
           return settings;
       }

       function instantiateMainScene() {
            mainSceneInstance = new SmartVizX.Scene(self, mainSceneXMLNode, mainSceneInstancesData, meshManager, materialManager, imageManager, physicsWorld, onSceneLoadedInternal, szLoader);
            mainSceneInstance.loadScene(meshList, materialList);
            currLoadingScene.push('MainScene');
       }

       function onSceneLoadedInternal(scn)  {
           if (mainSceneInstance === scn)   {
               mainSceneInstance.setParent(rootSceneNode);
               if (onSceneLoaded)
                   onSceneLoaded(scn, true);
           }
           else {
               if (onSceneLoaded)
                   onSceneLoaded(scn, false);
           }

           if (sceneList[scn.getSceneName()])   {
               sceneList[scn.getSceneName()].loaded = true;

               var remInd = loadSceneQueue.indexOf(scn.getSceneName());
               if (remInd >= 0)    {
                   loadSceneQueue.splice(remInd, 1);
               }
               var loadScnDat = loadSceneData[scn.getSceneName()];
               if (loadScnDat) {
                   for (var s = 0; s < loadScnDat.length; s++) {
                       loadScnDat[s].loadScene(meshList, materialList);
                   }

                   delete loadSceneData[scn.getSceneName()];
               }
           }
       }

       function onFileLoaded(xmlData)  {
           var xmlProjectNodes = xmlData.childNodes;
           var projectFound = false;
           if (xmlProjectNodes && xmlProjectNodes.length > 0) {
               for (var i = 0; i < xmlProjectNodes.length; i++) {
                   var xmlCurrProjectNode = xmlProjectNodes[i];
                   if (xmlCurrProjectNode.tagName === 'Project')  {
                       loadSettings(xmlCurrProjectNode);
                       projectName = xmlCurrProjectNode.getAttribute('name');
                       loadMeshList(xmlCurrProjectNode);
                       loadMaterialList(xmlCurrProjectNode);
                       loadBundledTextureList(xmlCurrProjectNode);
                       imageManager.setBundledTexturesList(bundledTextureList);
                       loadAllSceneData(xmlCurrProjectNode);
                       instantiateMainScene();
                       loadingCallbackID = setInterval(loaderUpdate, 50);
                   }
               }
           }
           else {
               console.log('Project: \'Project\' node missing (' + fileURL + ')');
           }
       }

       function loadAllSceneData(xmlProjectNode)    {
           var xmlSceneListNodeMain = xmlProjectNode.childNodes;
           if (xmlSceneListNodeMain && xmlSceneListNodeMain.length > 0)    {
               for (var p = 0; p < xmlSceneListNodeMain.length; p++)    {
                   var xmlSceneListNode = xmlSceneListNodeMain[p];
                   if (xmlSceneListNode.tagName === 'AllScenes')  {
                       var xmlCurrSceneNodeList = xmlSceneListNode.childNodes;
                       if (xmlCurrSceneNodeList)    {
                           var xmlSceneCount = xmlCurrSceneNodeList.length;
                           for (var i = 0; i < xmlSceneCount; i++)  {
                               var xmlSceneNode = xmlCurrSceneNodeList[i];
                               if (xmlSceneNode && xmlSceneNode.tagName === 'Scene')    {
                                   var sceneName = xmlSceneNode.getAttribute('name');
                                   var container = xmlSceneNode.getAttribute('container');
                                   sceneList[sceneName] = {xmlSceneNode:xmlSceneNode, loaded:false, container:container};
                               }
                           }
                       }
                   }
                   else if (xmlSceneListNode.tagName === 'MainScene') {
                       mainSceneXMLNode = xmlSceneListNode;
                       var instanceData = SmartVizX.Utils.getSceneInstanceData(null);
                       mainSceneInstancesData = instanceData;
                       var sceneName = mainSceneXMLNode.getAttribute('name');
                       var container = mainSceneXMLNode.getAttribute('container');
                       sceneList['MainScene'] = {xmlSceneNode:mainSceneXMLNode, loaded:false, container:container};
                   }
               }
           }
       }

       function loadMeshList(xmlProjectNode)   {
           var xmlMeshListNodeMain = xmlProjectNode.childNodes;
           if (xmlMeshListNodeMain && xmlMeshListNodeMain.length > 0)    {
               for (var p = 0; p < xmlMeshListNodeMain.length; p++)    {
                   var xmlMeshListNode = xmlMeshListNodeMain[p];
                   if (xmlMeshListNode.tagName === 'MeshList')  {
                       var xmlCurrMeshNodeList = xmlMeshListNode.childNodes;
                       if (xmlCurrMeshNodeList)    {
                           var xmlMeshNodeCount = xmlCurrMeshNodeList.length;
                           for (var i = 0; i < xmlMeshNodeCount; i++)  {
                               var xmlMeshNode = xmlCurrMeshNodeList[i];
                               if (xmlMeshNode && xmlMeshNode.tagName === 'Mesh')    {
                                   var xmlMeshName = xmlMeshNode.getAttribute('name');
                                   var fileName = xmlMeshNode.getAttribute('file');
                                   var useBufferGeomStr = xmlMeshNode.getAttribute('useBufferGeom');
                                   var useBufferGeom = useBufferGeomStr === 'true' ? true : false;
                                   var bundleName = xmlMeshNode.getAttribute('container');
                                   if (fileName && fileName != '')    {
                                       meshList[xmlMeshName] = {fileName:fileName, bundleName:bundleName, useBufferGeom:useBufferGeom};
                                       if (assetBasedOnBundle[bundleName] == undefined || assetBasedOnBundle[bundleName] == null)   {
                                           assetBasedOnBundle[bundleName] = {};
                                       }
                                       if (assetBasedOnBundle[bundleName].meshFile == undefined || assetBasedOnBundle[bundleName].meshFile == null)    {
                                           assetBasedOnBundle[bundleName].meshFile = [];
                                       }
                                       assetBasedOnBundle[bundleName].meshFile.push(fileName);
                                   }
                                   else {
                                       console.log('Project: file name missing for mesh (' + xmlMeshName + ')');
                                   }
                               }
                           }
                       }
                   }
               }
           }
       }

       function loadMaterialList(xmlProjectNode)   {
           var xmlMatListNodeMain = xmlProjectNode.childNodes;
           if (xmlMatListNodeMain && xmlMatListNodeMain.length > 0)    {
               for (var p = 0; p < xmlMatListNodeMain.length; p++)    {
                   var xmlMatListNode = xmlMatListNodeMain[p];
                   if (xmlMatListNode.tagName === 'MaterialList')  {
                       var xmlCurrMatNodeList = xmlMatListNode.childNodes;
                       if (xmlCurrMatNodeList)    {
                           var xmlMatNodeCount = xmlCurrMatNodeList.length;
                           for (var i = 0; i < xmlMatNodeCount; i++)  {
                               var xmlMatNode = xmlCurrMatNodeList[i];
                               if (xmlMatNode && xmlMatNode.tagName === 'Material')    {
                                   var xmlMatName = xmlMatNode.getAttribute('name');
                                   var fileName = xmlMatNode.getAttribute('file');
                                   var bundleName = xmlMatNode.getAttribute('container');
                                   if (fileName && fileName != '')    {
                                       materialList[xmlMatName] = {fileName:fileName, bundleName:bundleName};
                                       if (assetBasedOnBundle[bundleName] == undefined || assetBasedOnBundle[bundleName] == null)   {
                                           assetBasedOnBundle[bundleName] = {};
                                       }
                                       if (assetBasedOnBundle[bundleName].materialFile == undefined || assetBasedOnBundle[bundleName].materialFile == null)    {
                                           assetBasedOnBundle[bundleName].materialFile = [];
                                       }
                                       assetBasedOnBundle[bundleName].materialFile.push(fileName);
                                   }
                                   else {
                                       console.log('Project: file name missing for mesh (' + xmlMatName + ')');
                                   }
                               }
                           }
                       }
                   }
               }
           }
       }

       function loadBundledTextureList(xmlProjectNode)  {
           var xmlTexListNodeMain = xmlProjectNode.childNodes;
           if (xmlTexListNodeMain && xmlTexListNodeMain.length > 0)    {
               for (var p = 0; p < xmlTexListNodeMain.length; p++)    {
                   var xmlTexListNode = xmlTexListNodeMain[p];
                   if (xmlTexListNode.tagName === 'TextureList')  {
                       var xmlCurrTexNodeList = xmlTexListNode.childNodes;
                       if (xmlCurrTexNodeList)    {
                           var xmlTexNodeCount = xmlCurrTexNodeList.length;
                           for (var i = 0; i < xmlTexNodeCount; i++)  {
                               var xmlTexNode = xmlCurrTexNodeList[i];
                               if (xmlTexNode && xmlTexNode.tagName === 'Texture')    {
                                   var fileName = xmlTexNode.getAttribute('file');
                                   var bundleName = xmlTexNode.getAttribute('container');
                                   if (fileName && fileName != '')    {
                                       bundledTextureList[fileName] = {bundleName:bundleName};
                                       if (requiredTexFileQueue.indexOf(fileName) < 0)  {
                                           requiredTexFileQueue.push(fileName);
                                       }
                                       if (assetBasedOnBundle[bundleName] == undefined || assetBasedOnBundle[bundleName] == null)   {
                                           assetBasedOnBundle[bundleName] = {};
                                       }
                                       if (assetBasedOnBundle[bundleName].textureFile == undefined || assetBasedOnBundle[bundleName].textureFile == null)    {
                                           assetBasedOnBundle[bundleName].textureFile = [];
                                       }
                                       assetBasedOnBundle[bundleName].textureFile.push(fileName);
                                   }
                                   else {
                                       console.log('Project: file name missing for texture (' + xmlTexName + ')');
                                   }
                               }
                           }
                       }
                   }
               }
           }
       }

       function loadSettings(xmlData)  {
           if (xmlData == null || xmlData == undefined) {
               return;
           }

           var childXMLNodeList = xmlData.childNodes;
           var childNodesCount = xmlData.childNodes.length;

           if (childXMLNodeList && childNodesCount > 0)    {
               for (var i = 0; i < childNodesCount; i++)    {
                   var xmlCurrNode = childXMLNodeList[i];
                   if (xmlCurrNode.nodeType == 1 && xmlCurrNode.tagName === 'Settings')  {
                       settings = SmartVizX.Utils.loadAttributes(xmlCurrNode);
                       break;
                   }
               }
           }
       }

       var vertPos1;
       var vertPos2;
       function createDebugRay(from, to)    {

           if (vertPos1 == undefined || vertPos1 == null)   {
               vertPos1 = new THREE.Vector3();
               vertPos2 = new THREE.Vector3();
           }

           vertPos1.copy(from);
           vertPos2.copy(to);

           if (debugLine == null)   {
               var material = new THREE.LineBasicMaterial({
        	          color: 0x0000ff
                });

                var geometry = new THREE.Geometry();
                geometry.vertices.push(
                	vertPos1,
                	vertPos2
                );

                debugLine = new THREE.Line( geometry, material );
                debugLine.position.set(0.0, 0.0, 0.0);
                debugLine.quaternion.set(0.0, 0.0, 0.0, 1.0);
                debugLine.updateMatrix();
                SmartVizX.Settings.debugMeshPool.addDebugMesh(debugLine);
            }
            else {
                debugLine.geometry.vertices[0] = vertPos1;
                debugLine.geometry.vertices[1] = vertPos2;
                debugLine.geometry.verticesNeedUpdate = true;
            }
       }
    }
})();

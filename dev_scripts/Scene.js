'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

  SmartVizX.Scene = function(project, sceneXmlParent, properties, meshManager, matManager, imgManager, phWorld, onLoaded, szLoader)   {

      var parentProject = project;
      var meshManager = meshManager;
      var materialManager = matManager;
      var imageManager = imgManager;
      var physicsWorld = phWorld;
      var onSceneLoaded = onLoaded;
      var archieveLoader = szLoader;

      var allNodesList = [];
      var waitingForMaterial = {};
      var currNodeMeshLoaded = -1;
      var sceneName = "";
      var rootSceneNode = null;
      var meshList = null;
      var materialList = null;
      var sceneDataXML = null;
      var sceneData = null;
      var sceneTypeName = "";
      var childScenes = [];
      var sceneBound = new THREE.Box3();
      var dirtyBound = true;
      var renderWithSkyCamera = false;
      var sceneLoadedCalled = false;
      var sceneLoaded = false;
      var childScenesBasedOnTypeName = {};
      var loadingPaused = false;
      var checkForUnpause = false;
      var container;
      var startedLoading = false;
      var requiredTexFiles = [];

      this.testName = null;

      var scope = this;

      (function()   {
          startedLoading = false;
          sceneName = properties.sceneName;//sceneXmlParent.getAttribute('name');
          var hasMesh = sceneXmlParent.getAttribute('meshName');
          var typeName = sceneXmlParent.getAttribute('sceneType');
          container = sceneXmlParent.hasAttribute('container')?sceneXmlParent.getAttribute('container'):undefined;
          if (typeName == undefined || typeName == null)  {
              sceneTypeName = "";
          }
          else {
              sceneTypeName = typeName;
          }

          scope.testName = properties.name;

          rootSceneNode = new SmartVizX.SceneNode((hasMesh && hasMesh !== ''), physicsWorld);
          setRootNodeProperties(rootSceneNode, properties, sceneXmlParent);
          rootSceneNode.setPhysicsEnabled(false, false);
          sceneLoadedCalled = false;
          sceneLoaded = false;
          currNodeMeshLoaded = -1;

          requiredTexFiles = [];
          var currTexInd = 0;
          var texAttrib = sceneXmlParent.getAttribute('requiredTex' + currTexInd);
          while(texAttrib)  {
              if ( texAttrib != '')    {
                  requiredTexFiles.push(texAttrib);
              }

              currTexInd++;
              texAttrib = sceneXmlParent.getAttribute('requiredTex' + currTexInd);
          }
      })();

      function startLoadingNodeList()    {
          var childXMLNodeList = sceneXmlParent.childNodes;
          if (childXMLNodeList && childXMLNodeList.length > 0)    {
              loadNodeList(childXMLNodeList, rootSceneNode);
          }

          loadSceneData();
      }

      scope.loadScene = function(allLoadedMesh, allLoadedMaterial)   {
          if (startedLoading === false && currNodeMeshLoaded < 0 && scope.isSceneLoaded () === false)
          {
              startedLoading = true;
              startLoadingNodeList();

              meshList = allLoadedMesh;
              materialList = allLoadedMaterial;
              sceneLoadedCalled = false;
              sceneLoaded = false;
              loadingPaused = false;
              checkForUnpause = false;
              proceedToNextNode();
              //console.log('## Scene loading : ' + scope.getSceneName());

              /*if (requiredTexFiles && requiredTexFiles.length > 0)  {
                  for (var i = 0; i < requiredTexFiles.length; i++) {
                      imageManager.loadImage(SmartVizX.Settings.textureFilePath + requiredTexFiles[i]);
                  }
              }*/
          }
          else {
              scope.setPauseLoading(false);
          }
     }

     scope.setPauseLoading = function(pause)    {
         if (pause) {
             if (currNodeMeshLoaded >= 0 && scope.isSceneLoaded() == false)    {
                 loadingPaused = true;
             }
         }
         else {
             loadingPaused = false;
         }
     }

     scope.isSceneLoaded = function()   {
         if (sceneLoaded === true)  {
            return true;
         }

         sceneLoaded = currNodeMeshLoaded === allNodesList.length && Object.getOwnPropertyNames(waitingForMaterial).length === 0;
         return sceneLoaded;
     }

     scope.getSceneName = function()    {
         return sceneName;
     }

     scope.getSceneInstanceName = function()   {
         return rootSceneNode.getName();
     }

     scope.isVisible = function() {
         return rootSceneNode.getVisible();
     }

     scope.setVisible = function(visible)    {
         rootSceneNode.setVisible(visible);
     }

     scope.setParent = function(newParent)   {
         if (newParent != null && newParent != undefined)   {
            rootSceneNode.setParent(newParent);
            newParent.immediateChildScenes.push(scope);
         }
     }

     scope.update = function(delta_time)    {
         if (scope.isVisible() && scope.isSceneLoaded())  {
             rootSceneNode.update(delta_time);
         }
     }

     scope.checkLoading = function()    {
         if (checkForUnpause)   {
             proceedToNextNode();
         }
         else if (scope.isSceneLoaded())  {
             var childSceneCount = childScenes.length;
             for (var i = 0; i < childSceneCount; i++)  {
                 if (childScenes[i].getSceneLoadedCalled() === false && childScenes[i].isSceneLoaded())    {
                     onSceneLoaded(childScenes[i]);
                     childScenes[i].setSceneLoadedCalled(true);
                 }
             }

             rootSceneNode.checkLoading();
         }
     }

     scope.getSceneData = function() {
         return sceneData;
     }

     scope.getSceneNodeByName = function(sceneNodeName) {
         var nodeNames = sceneNodeName.split('/');
         var count = nodeNames.length;

         if (count <= 1)
            return rootSceneNode.getChildNodeByName(sceneNodeName);

        var foundCurr = null;
        for (var i = 0; i < count; i++) {
            var currName = nodeNames[i];

            if (foundCurr == null)  {
                foundCurr = rootSceneNode.getChildNodeByName(currName);
            }
            else {
                foundCurr = foundCurr.getChildNodeByName(currName);
            }

            if (foundCurr == null)
                break;
        }

        return foundCurr;
     }

     scope.getSceneTypeName = function()    {
         return sceneTypeName;
     }

     scope.updateWorldMatrixOfRootScene = function(force)   {
         rootSceneNode.getThreeNode().updateMatrixWorld(force);
     }

     scope.setPhysicsEnabled = function(enabled, applyToChild) {

         var nodesCount = allNodesList.length;
         for (var i = 0; i < nodesCount; i++)   {
             allNodesList[i].sceneNode.setPhysicsEnabled(enabled, false);
         }
         rootSceneNode.setPhysicsEnabled(enabled, false);

         if (applyToChild)  {
             var childSceneCount = childScenes.length;
             for(var i = 0; i < childSceneCount; i++)  {
                 childScenes[i].setPhysicsEnabled(enabled, applyToChild);
             }
         }
     }

     scope.setPhysicsEnabledOnlyToChildNodes = function(enabled)    {
         rootSceneNode.setPhysicsEnabledOnlyToChildNodes(enabled);
     }

     scope.getAllChildScenes = function()   {
         return childScenes;
     }

     scope.getDisplayText = function()   {
         if (rootSceneNode) {
             return rootSceneNode.getDisplayText();
         }

         return '';
     }

     scope.getWorldPosition = function()    {
         if (rootSceneNode) {
             return rootSceneNode.getWorldPosition();
         }

         return null;
     }

     scope.getWorldOrientation = function() {
         if (rootSceneNode) {
             return rootSceneNode.getWorldOrientation();
         }

         return null;
     }

     scope.getSceneBound = function(force) {
         if (dirtyBound || force)   {
            sceneBound.setFromObject(rootSceneNode.getThreeNode());
            dirtyBound = false;
        }
        return sceneBound;
     }

     scope.setPosition = function(pos)  {
         if (rootSceneNode) {
             rootSceneNode.setPosition(pos);
         }
     }

     scope.setOrientation = function(ort)  {
         if (rootSceneNode) {
             rootSceneNode.setOrientation(ort);
         }
     }

     scope.getSceneLoadedCalled = function()    {
         return sceneLoadedCalled;
     }

     scope.setSceneLoadedCalled = function(called)  {
         sceneLoadedCalled = called;
     }

     scope.getAllScenesByTypeName = function(sceneTypeName, recursive)    {
         var scenes = [];
         var currScenes = childScenesBasedOnTypeName[sceneTypeName];
         if (currScenes)    {
             for (var i = 0; i < currScenes.length; i++)    {
                 scenes.push(currScenes[i]);
                 if (recursive) {
                     var fromChild = currScenes[i].getAllScenesByTypeName(sceneTypeName, true);
                     if (fromChild && fromChild.length > 0) {
                         scenes = scenes.concat(fromChild);
                     }
                 }
             }
         }
         else {
             for (var i = 0; i < childScenes.length; i++)    {
                 if (recursive) {
                     var fromChild = childScenes[i].getAllScenesByTypeName(sceneTypeName, true);
                     if (fromChild && fromChild.length > 0) {
                         scenes = scenes.concat(fromChild);
                     }
                 }
             }
         }

         return scenes;
     }

     scope.getContainer = function()    {
         return container;
     }

     scope.getAllRequiredTextureFiles = function()  {
         return requiredTexFiles;
     }

     function startLoadingNodeMesh()  {
         if (allNodesList)    {
             var nodesCount = allNodesList.length;
             while (currNodeMeshLoaded < nodesCount) {
                 var currNode = allNodesList[currNodeMeshLoaded];
                 if (currNode.meshName && currNode.meshName != '' && meshList[currNode.meshName] && meshList[currNode.meshName].fileName && meshList[currNode.meshName].fileName !== '')   {
                     var isBundle = (SmartVizX.Settings.loadFromBundle && meshList[currNode.meshName].bundleName)?true:false;
                     var filePath = meshList[currNode.meshName].fileName;
                     if (isBundle == false) {
                         filePath = SmartVizX.Settings.meshFilePath + meshList[currNode.meshName].fileName;
                     }

                     var bundlePath = null;

                     if (meshList[currNode.meshName].bundleName && meshList[currNode.meshName].bundleName != '')    {
                         bundlePath = SmartVizX.Settings.mediaPath + meshList[currNode.meshName].bundleName;
                     }

                     var useBufferGeom = meshList[currNode.meshName].useBufferGeom?true:false;

                     //console.log("Loading mesh : " + filePath);
                     meshManager.loadMesh(filePath, onMeshLoaded, onMeshLoadFailed, null, bundlePath, meshList, useBufferGeom);
                     break;
                 }
                 else {
                     currNodeMeshLoaded++;
                 }
             }
         }
     }

     function onMeshLoaded(loadedMesh, meshFileName, userData)  {

         var currNode = allNodesList[currNodeMeshLoaded];
         currNode.sceneNode.setGeometry(loadedMesh);
         currNode.sceneNode.setCastReceiveShadow(currNode.castShadows, currNode.receiveShadows);
         currNode.meshLoaded = true;
         currNode.materialsLoaded = 0;
         if (currNode.materialNames) {
             currNode.sceneNode.setMaterialCount(currNode.materialNames.length);

             for (var i = 0; i < currNode.materialNames.length; i++)  {
                 var matName = currNode.materialNames[i];
                 if (materialList[matName]) {
                     var matFName = materialList[matName].fileName;

                     if (waitingForMaterial[matFName] == undefined)  {
                         waitingForMaterial[matFName] = [];
                     }

                     if (matName && matName != '' && materialList[matName] && materialList[matName].fileName && materialList[matName].fileName !== '')   {
                         waitingForMaterial[matFName].push(currNode);

                         var isBundle = (SmartVizX.Settings.loadFromBundle && materialList[matName].bundleName)?true:false;
                         var filePath = materialList[matName].fileName;
                         if (isBundle == false) {
                             filePath = SmartVizX.Settings.materialFilePath + materialList[matName].fileName;
                         }
                         var bundlePath = null;
                         if (materialList[matName].bundleName && materialList[matName].bundleName != '')  {
                             bundlePath = SmartVizX.Settings.mediaPath + materialList[matName].bundleName;
                         }
                         materialManager.loadMaterial(filePath, onMaterialLoaded, onMaterialLoadFailed, {sceneNode:currNode, index:i}, bundlePath);
                     }
                 }
             }
         }

         proceedToNextNode();
     }

     function onMaterialLoaded(material, fileName, matData)    {

         var allWaitingDatas = waitingForMaterial[fileName];
         if (allWaitingDatas)  {
             var waitingDataInd = allWaitingDatas.indexOf(matData.sceneNode);
             if (waitingDataInd >= 0)   {
                 var currWaitingData = allWaitingDatas[waitingDataInd];
                 currWaitingData.sceneNode.setMaterial(matData.index, material);
                 currWaitingData.materialsLoaded++;

                 allWaitingDatas.splice(waitingDataInd, 1);
             }

             if (allWaitingDatas.length == 0)   {
                 waitingForMaterial[fileName] = undefined;
                 delete waitingForMaterial[fileName];
             }
         }
         else {
             //console.log('Material already set \'' + fileName + '\'');
         }
     }

     function onMaterialLoadFailed(error, fileName)   {
         var currNodeData = waitingForMaterial[fileName];
         console.log(error);
         if (currNodeData)  {
             waitingForMaterial[fileName] = undefined;
             delete waitingForMaterial[fileName];
         }
     }

     function proceedToNextNode() {
         if (loadingPaused) {
             checkForUnpause = true;
         }
         else {
             currNodeMeshLoaded++;
             startLoadingNodeMesh();
             checkForUnpause = false;
         }
     }

     function onMeshLoadFailed(failedString, fileName, userData)    {
         console.Log(failedString);
         proceedToNextNode();
     }

     function loadNodeList(childXMLNodeList, currRootSceneNode)  {
         var sceneNodeCount = childXMLNodeList.length;
         for (var i = 0; i < sceneNodeCount; i++) {
             var xmlCurrNode = childXMLNodeList[i];
             if (xmlCurrNode.tagName === 'Node')  {
                 var newSceneNode = loadNode(xmlCurrNode);
                 if (currRootSceneNode && newSceneNode)  {
                     if (newSceneNode instanceof SmartVizX.Scene) {
                         newSceneNode.setParent(currRootSceneNode);
                     }
                     else {
                         newSceneNode.setParent(currRootSceneNode);
                     }
                 }
             }
             else if (xmlCurrNode.tagName === 'SceneData')  {
                 sceneDataXML = xmlCurrNode;
             }
         }
     }

     function loadNode(currXmlNode)  {
         var nodeName = currXmlNode.getAttribute('name');
         var meshName = currXmlNode.getAttribute('meshName');
         var sourceScene = currXmlNode.getAttribute('sourceScene');
         var castShadows = currXmlNode.getAttribute('castShadows')?currXmlNode.getAttribute('castShadows'):false;
         var receiveShadows = currXmlNode.getAttribute('receiveShadows')?currXmlNode.getAttribute('receiveShadows'):false;

         renderWithSkyCamera = currXmlNode.getAttribute('renderWithSkyCamera');

         if (sourceScene)   {
             var sceneInstanceData = SmartVizX.Utils.getSceneInstanceData(currXmlNode);
             if (sceneInstanceData) {
                 var newSceneInstance = parentProject.loadSceneInstance(sceneInstanceData);
                 childScenes.push(newSceneInstance);

                 if (childScenesBasedOnTypeName[newSceneInstance.getSceneTypeName()] == undefined)    {
                     childScenesBasedOnTypeName[newSceneInstance.getSceneTypeName()] = [];
                 }

                 childScenesBasedOnTypeName[newSceneInstance.getSceneTypeName()].push(newSceneInstance);

                 return newSceneInstance;
             }
         }
         else {
             var materialNames = [];
             // Currently only supports 5 materials per mesh
             for(var i = 0; i < SmartVizX.Settings.maxMaterialCountPerMesh; i++)   {
                 var attrib = currXmlNode.getAttribute('material' + i);
                 if (attrib)  {
                     materialNames.push(attrib);
                 }
             }

             var sceneNode = new SmartVizX.SceneNode(meshName?true:false, physicsWorld);
             setNodeProperties(sceneNode, currXmlNode);

             var node = {meshLoaded:false, nodeName:nodeName, meshName:meshName, materialNames:materialNames, sceneNode:sceneNode, castShadows:castShadows, receiveShadows:receiveShadows};
             allNodesList.push(node);
             var childXMLNodeList = currXmlNode.childNodes;
             if (childXMLNodeList)    {
                 loadNodeList(childXMLNodeList, sceneNode);
             }

             return sceneNode;
         }
     }

     function setNodeProperties(sceneNode, xmlNode) {
         var nodeName = xmlNode.getAttribute('name');
         var positionString = xmlNode.getAttribute('position');
         var rotationString = xmlNode.getAttribute('rotation');
         var scaleString = xmlNode.getAttribute('scale');
         var isVisibleString = xmlNode.getAttribute('visible');

         var position = SmartVizX.Utils.getVector(positionString);
         var quaternion = SmartVizX.Utils.getQuaternion(rotationString);
         var scale = SmartVizX.Utils.getVector(scaleString);

         var isVisible = SmartVizX.Utils.getBool(isVisibleString);

         var displayText = xmlNode.getAttribute('displayText');

         sceneNode.setName(nodeName);
         sceneNode.setPosition(position);
         sceneNode.setOrientation(quaternion);
         sceneNode.setScale(scale);
         sceneNode.setVisible(isVisible);
         if (displayText && displayText != '')  {
             sceneNode.setDisplayText(displayText);
         }

         setPhysicsToNode(sceneNode, xmlNode);
     }

     function setPhysicsToNode(sceneNode, xmlNode)    {
         for (var i = 0; i < SmartVizX.Settings.maxColliderCountPerNode; i++)   {
             var boxColliderStr = xmlNode.getAttribute('BoxCollider' + i);
             if (boxColliderStr)    {
                 var boxSize = SmartVizX.Utils.getVector(boxColliderStr);

                 var boxColliderOffsetStr = xmlNode.getAttribute('BoxColliderOffset' + i);
                 var boxOffset = new THREE.Vector3(0.0, 0.0, 0.0);

                 if (boxColliderOffsetStr)  {
                     boxOffset = SmartVizX.Utils.getVector(boxColliderOffsetStr);
                 }

                 //'radius' if present, it is either a cylinder or sphere
                 //'height' if present with 'radius' then a cylinder otherwise sphere
                 //'width' if present without the above then a cube
                 //'width' and 'height' box with 'width' and 'height' and depth same as 'height'
                 //'width', 'height' and 'depth' is a box
                 //'material' physics material of the body
                 //'mass' mass of the body
                 //'fixedRotation' for fixed rotation

                 sceneNode.setPhysicsEnabled(true);
                 sceneNode.addPhysics({width:boxSize.x * 0.5, height:boxSize.y * 0.5, depth:boxSize.z * 0.5, material:SmartVizX.Settings.worldPhysicsMaterial, mass:0.0, offset:boxOffset});
                 if (sceneNode.getCannonBody()) {
                     sceneNode.getCannonBody().containerScene = scope;
                     sceneNode.setPhysicsStatic();
                 }
             }
         }
     }

     function setRootNodeProperties(sceneNode, nodeProperties, sceneXmlParent) {

         var meshName = sceneXmlParent.getAttribute('meshName');

         var materialNames = [];
         // Currently only supports 5 materials per mesh
         for(var i = 0; i < SmartVizX.Settings.maxMaterialCountPerMesh; i++)   {
             var attrib = sceneXmlParent.getAttribute('material' + i);
             if (attrib)  {
                 materialNames.push(attrib);
             }
         }

         var node = {meshLoaded:false, nodeName:nodeProperties.name, meshName:meshName, materialNames:materialNames, sceneNode:sceneNode};
         allNodesList.push(node);

         //var nodeProperties {name:instanceName, sceneName:sceneName, position:pos, rotation:rot, scale:scale, visible:visible};

         sceneNode.setName(nodeProperties.name);
         sceneNode.setPosition(nodeProperties.position);
         sceneNode.setOrientation(nodeProperties.rotation);
         sceneNode.setScale(nodeProperties.scale);
         sceneNode.setVisible(nodeProperties.visible);

         if (nodeProperties.displayText && nodeProperties.displayText != '')  {
             sceneNode.setDisplayText(nodeProperties.displayText);
         }

         setPhysicsToNode(sceneNode, sceneXmlParent);
     }

     function onLoadError(errorstr)   {
         console.log(errorstr);
     }

     function loadSceneData()   {
         if (sceneDataXML)  {
             sceneData = {};
             loadSceneDataRecursive(sceneData, sceneDataXML);
         }
     }

     function loadSceneDataRecursive(parentObject, parentXMLObject)  {
         var childXMLNodeList = parentXMLObject.childNodes;
         var childNodesCount = parentXMLObject.childNodes.length;

         if (childXMLNodeList && childNodesCount > 0)    {
             for (var i = 0; i < childNodesCount; i++) {
                 var xmlCurrNode = childXMLNodeList[i];
                 if (xmlCurrNode.nodeType == 1) {
                     var nodeData = {};
                     nodeData['attributes'] = SmartVizX.Utils.loadAttributes(xmlCurrNode);
                     loadSceneDataRecursive(nodeData, xmlCurrNode);
                     if (parentObject[xmlCurrNode.tagName] == undefined || parentObject[xmlCurrNode.tagName] == null) {
                         parentObject[xmlCurrNode.tagName] = nodeData;
                     }
                     else {
                         if (Array.isArray(parentObject[xmlCurrNode.tagName]))  {
                             parentObject[xmlCurrNode.tagName].push(nodeData);
                         }
                         else {
                             var prvData = parentObject[xmlCurrNode.tagName];
                             parentObject[xmlCurrNode.tagName] = [prvData, nodeData];
                         }
                     }
                 }
             }
         }
     }
  }

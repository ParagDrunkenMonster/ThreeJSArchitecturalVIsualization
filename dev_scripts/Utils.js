'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempVec2 = new THREE.Vector3();
    var tempVec3 = new THREE.Vector3();

    var tempQuat1 = new THREE.Quaternion();
    var tempQuat2 = new THREE.Quaternion();

    var tempMat1 = new THREE.Matrix4();

    SmartVizX.Utils = function()   {

    };

    SmartVizX.Utils.getFileNameFromPath = function(fileURL)    {
        var localURL = fileURL;
        var filename = localURL.split("/").pop();
        return filename;
    }

    SmartVizX.Utils.getFileExtension = function(fileURL)    {
        var localURL = fileURL;
        var result = localURL.split('.');
        if (result && result.length > 0)
            return result[result.length - 1];
        return null;
    }

    SmartVizX.Utils.rgb2hex = function(red, green, blue) {
        var rgb = blue | (green << 8) | (red << 16);
        return '#' + (0x1000000 + rgb).toString(16).slice(1)
    }

    SmartVizX.Utils.getVectorValues = function(str) {
        var result = [];
        var start = 0;
        var end = 0;
        while( end < str.length ) {
            end = str.indexOf(' ', start );
            if( end === -1 ) {
                end = str.length;
            }
            var num =  parseFloat( str.substring( start, end ) );
            if( num != undefined && num != NaN)    {
                result.push( num );
            }
            start = end + 1;
        }
        return result;
    }

    SmartVizX.Utils.getVector = function(str) {
        if (str)    {
            var result = SmartVizX.Utils.getVectorValues(str);
            return new THREE.Vector3(result[0], result[1], result[2]);
        }
        return new THREE.Vector3(0.0, 0.0, 0.0);
    }

    SmartVizX.Utils.getQuaternion = function(str) {
        if (str)    {
            var result = SmartVizX.Utils.getVectorValues(str);
            return new THREE.Quaternion(result[0], result[1], result[2], result[3]);
        }
        return new THREE.Quaternion(0.0, 0.0, 0.0, 0.0);
    }

    SmartVizX.Utils.getBool = function(val)    {
        if (val)
            return !!JSON.parse(String(val).toLowerCase());

        return false;
    }

    SmartVizX.Utils.getFloatValue = function(valStr)   {
        if (valStr && valStr != '') {
            var num = parseFloat( valStr );
            if (isFinite(num))
                return num;
        }

        return 0;
    }

    SmartVizX.Utils.getSceneInstanceData = function(xmlNode)   {
        if (xmlNode)    {
            var instanceName = xmlNode.getAttribute('name');
            var sceneName = xmlNode.getAttribute('sourceScene');
            var pos = SmartVizX.Utils.getVector(xmlNode.getAttribute('position'));
            var rot = SmartVizX.Utils.getQuaternion(xmlNode.getAttribute('rotation'));
            var scale = SmartVizX.Utils.getVector(xmlNode.getAttribute('scale'));
            var visible = SmartVizX.Utils.getBool(xmlNode.getAttribute('visible'));
            var castShadows = xmlNode.getAttribute('castShadows')?currXmlNode.getAttribute('castShadows'):false;
            var receiveShadows = xmlNode.getAttribute('receiveShadows')?currXmlNode.getAttribute('receiveShadows'):false;

            var displayText = xmlNode.getAttribute('displayText')?xmlNode.getAttribute('displayText'):null;
            var data = {name:instanceName, sceneName:sceneName, position:pos, rotation:rot, scale:scale, visible:visible, displayText:displayText, castShadows:castShadows, receiveShadows:receiveShadows};
            return data;
        }
        else {
            //Main Scene
            var data = {name:'MainScene', sceneName:'MainScene', position:new THREE.Vector3(0.0, 0.0, 0.0), rotation:new THREE.Quaternion(), scale:new THREE.Vector3(1.0, 1.0, 1.0), visible:true};
            return data;
        }
    }

    SmartVizX.Utils.getRandomColor = function() {
        var letters = '0123456789ABCDEF'.split('');
        var color = '#';
        for (var i = 0; i < 6; i++ ) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }

    SmartVizX.Utils.isAnyNumberNaN = function(valuesArr)   {
        var count = valuesArr.length;
        for (var i = 0; i < count; i++) {
            if (isNaN(valuesArr[i]))
                return true;
        }

        return false;
    }

    SmartVizX.Utils.parseColor = function(str) {
        var result = [];
        var start = 0;
        var end = 0;
        start = str.indexOf("(") + 1;
        while( end < str.length ) {
            end = str.indexOf(' ', start );
            if( end === -1 ) {
                end = str.length;
            }
            var num =  parseFloat( str.substring( start, end ) );
            if( num != undefined && num != NaN)    {
                result.push( num );
            }
            start = end + 1;
        }
        return result;
    }

    SmartVizX.Utils.loadAttributes = function(xmlNode)  {
        var attributes = {};

        for (var i = 0 ; i < xmlNode.attributes.length; i++)
        {
            var attrib = xmlNode.attributes[i];
            var result = SmartVizX.Utils.getVectorValues(attrib.value);
            var attribValue = attrib.value;
            if ( SmartVizX.Utils.isAnyNumberNaN(result) == false)   {
                if (result.length >= 4)
                    attribValue = new THREE.Quaternion(result[0], result[1], result[2], result[3]);
                else if (result.length == 3)
                    attribValue = new THREE.Vector3(result[0], result[1], result[2]);
                else if (result.length == 2)
                    attribValue = new THREE.Vector2(result[0], result[1]);
                else if (result.length == 1 )
                    attribValue = result[0];
            }

            if(attrib.name == "hsLightSkyColor" || attrib.name == "hsLightGroundColor") {
                var color = SmartVizX.Utils.parseColor(attribValue);;
                attribValue = new THREE.Color(color[0], color[1], color[2]);
            }

            attributes[attrib.name] = attribValue;
        }

        return attributes;
    }

    SmartVizX.Utils.getSceneType = function(scene) {
        return SmartVizX.ApplicationSceneData.getSceneIDByTypeName(scene.getSceneTypeName());
    }

    SmartVizX.Utils.isSceneType = function(scene, sceneType)  {
        var localSceneType = SmartVizX.ApplicationSceneData.getSceneIDByTypeName(scene.getSceneTypeName());
        return localSceneType === sceneType;
    }

    SmartVizX.Utils.isAllSceneTypesLoaded = function(project, sceneType) {
        var allSceneTypes = project.getAllScenesByTypeName(SmartVizX.ApplicationSceneData.getSceneNameByID(sceneType));
        if (allSceneTypes)  {
            var count = allSceneTypes.length;
            var allTypesLoaded = true;
            for (var i = 0; i < count; i++) {
                if (allSceneTypes[i].isSceneLoaded() === false) {
                    allTypesLoaded = false;
                    break;
                }
            }

            return allTypesLoaded;
        }

        return true;
    }

    SmartVizX.Utils.isChildSceneTypeLoaded = function(scene, sceneType) {
        var allSceneTypes = scene.getAllScenesByTypeName(SmartVizX.ApplicationSceneData.getSceneNameByID(sceneType), true);
        if (allSceneTypes)  {
            var count = allSceneTypes.length;
            var allTypesLoaded = true;
            for (var i = 0; i < count; i++) {
                if (allSceneTypes[i].isSceneLoaded() === false) {
                    allTypesLoaded = false;
                    break;
                }
            }

            return allTypesLoaded;
        }

        return false;
    }

    SmartVizX.Utils.getDataArrayFromSceneData = function(scene, dataPath)   {
        var sceneData = scene.getSceneData();
        if (sceneData)  {
            var pathNodes = dataPath.split('/');
            if (pathNodes && pathNodes.length > 0)  {
                var returnData = [];
                var finalNode = sceneData;
                while(pathNodes.length > 0) {
                    if (finalNode[pathNodes[0]])    {
                        finalNode = finalNode[pathNodes[0]];
                        pathNodes.splice(0, 1);
                    }
                    else {
                        return null;
                    }
                }

                if (finalNode)  {
                    if (Array.isArray(finalNode)) {
                        for (var i = 0; i < finalNode.length; i++)  {
                            returnData.push(finalNode[i]);
                        }
                    }
                    else {
                        returnData.push(finalNode);
                    }
                }
                if (returnData && returnData.length > 0)
                    return returnData;
            }
        }

        return null;
    }

    SmartVizX.Utils.getSceneNodeFromSceneData = function(scene, dataPath)    {
        var sceneDataArr = SmartVizX.Utils.getDataArrayFromSceneData(scene, dataPath);
        if (sceneDataArr)  {
            var resultDataArr = [];
            for (var i = 0; i < sceneDataArr.length; i++)  {
                var cameraData = sceneDataArr[i];
                if (cameraData && cameraData.attributes.sourceNode)   {
                    var targetNodeName = cameraData.attributes.sourceNode;
                    var sourceNode = scene.getSceneNodeByName(targetNodeName);
                    if (sourceNode) {
                        scene.updateWorldMatrixOfRootScene(true);

                        var newResultData = {sceneNode:sourceNode};
                        resultDataArr.push(newResultData);
                    }
                }
            }

            if (resultDataArr && resultDataArr.length > 0)
                return resultDataArr;
        }

        return null;
    }

    SmartVizX.Utils.getCameraRotationFromSceneNode = function(sceneNode)  {
        var ort = null;
        //var scale = null;
        if (sceneNode instanceof SmartVizX.SceneNode)   {
            ort = sceneNode.getWorldOrientation();
            //scale = sceneNode.scale;
        }
        else {
            ort = sceneNode.getWorldQuaternion();
            //scale = sceneNode.getScale();
        }

        /*if (scale)  {
            if (scale)
        }*/

        tempVec1.set(0.0, 0.0, -1.0);
        tempVec1.applyQuaternion(ort);//direction;

        tempVec2.set(0.0, 1.0, 0.0);//up Vector

        tempVec3.set(0.0, 0.0, 0.0);// localPosition

        tempMat1.lookAt(tempVec1, tempVec3, tempVec2);
        tempQuat1.setFromRotationMatrix(tempMat1);

        return tempQuat1;
    }

    SmartVizX.Utils.getRayFromCamera = function(camera, touchPos, windowSize)  {
        var mouse = new THREE.Vector2();
        mouse.set( (touchPos.x/windowSize.x) * 2 - 1, -(touchPos.y/windowSize.y) * 2 + 1 );

        var origin = new THREE.Vector3();
        var direction = new THREE.Vector3();

        if ( camera instanceof THREE.PerspectiveCamera ) {
            origin.setFromMatrixPosition( camera.matrixWorld );
            direction.set( mouse.x, mouse.y, 0.5 ).unproject( camera ).sub( origin ).normalize();
        }
        else if ( camera instanceof THREE.OrthographicCamera ) {
            origin.set( coords.x, coords.y, ( camera.near + camera.far ) / ( camera.near - camera.far ) ).unproject( camera ); // set origin in plane of camera
            direction.set( 0, 0, - 1 ).transformDirection( camera.matrixWorld );
        }
        else {
            console.error( 'THREE.Raycaster: Unsupported camera type.' );
        }

        return {origin:origin, direction:direction};
    }

    var tempRayData = null; // for debugging purpose
    SmartVizX.Utils.selectScene = function(applicatoinInstance, touchData)   {
        if (applicatoinInstance && applicatoinInstance.getProject() && applicatoinInstance.getCurrentCameraController())    {
            if (!SmartVizX.Settings.enableRaycastintInDebugCamera && applicatoinInstance.isDebugCameraEnabled())
                return null;

            var camController = applicatoinInstance.getViViZCameraController();

            // Debug Code
            if ( SmartVizX.Settings.raycastInDebugCameraWithLastMainCameraRay == false && camController && camController.getEnabled() == false)   {
                if (tempRayData != null)
                    touchData = null;
            }

            var camera = applicatoinInstance.getCurrentCameraController().getCamera();
            if (camera) {
                var project = applicatoinInstance.getProject();
                var windowSize = applicatoinInstance.getWindowSize();

                var rayData = null;

                if (touchData != null)
                    rayData = SmartVizX.Utils.getRayFromCamera(camera, touchData, windowSize);

                // Debug Code
                if (rayData != null)    {
                    tempRayData = rayData;
                }
                else {
                    rayData = tempRayData;
                }
                var result = {};
                if (rayData && project.rayCast(rayData.origin, rayData.direction, result)) {
                    if (result) {
                        var sceneSelected = result.scene;
                        if (sceneSelected)
                            var sceneName = sceneSelected.getSceneName();
                        return sceneSelected;
                    }
                }
            }
        }

        return null;
    }

    SmartVizX.Utils.switchView = function(camController, cameraDataArr, currCameraIndex, nextOrPrv, lastSceneNode, allPaths) {
        if (cameraDataArr && cameraDataArr.length > 0)  {

            if (nextOrPrv)   {
                currCameraIndex++;
                if (currCameraIndex >= cameraDataArr.length)
                    currCameraIndex = 0;
            }
            else {
                currCameraIndex--;
                if (currCameraIndex < 0)
                    currCameraIndex = cameraDataArr.length - 1;
            }

            var cameraData = cameraDataArr[currCameraIndex];
            if (camController instanceof SmartVizX.ViViZCameraController)   {
                var sceneNode = cameraData['sceneNode'];
                var path = null;
                var reverse = false;
                if (allPaths)   {
                    path = SmartVizX.Utils.getPath(allPaths, lastSceneNode, sceneNode);
                    if (path == null || path == undefined)  {
                        path = SmartVizX.Utils.getPath(allPaths, sceneNode, lastSceneNode);
                        reverse = true;
                    }
                }
                if (path)   {
                    camController.followPath(path, {setToInitialPosOrt:false, reverse:reverse});
                }
                else {
                    var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(sceneNode);
                    camController.moveToPositionOrientation(sceneNode.getWorldPosition(), ort);
                }
                return {result:true, newCameraIndex:currCameraIndex, currSceneNode:sceneNode};
            }
            else {
                return {result:false};
            }
        }

        return {result:false};
    }

    SmartVizX.Utils.getImmediateChildScenesOfType = function(scene, type)   {
        var allChildScens = scene.getAllChildScenes();
        var result = [];
        if (allChildScens)  {
            for (var i = 0; i < allChildScens.length; i++)  {
                if (allChildScens[i])   {
                    if (SmartVizX.Utils.isSceneType(allChildScens[i], type))  {
                        result.push(allChildScens[i]);
                    }
                }
            }
        }

        return result;
    }

    SmartVizX.Utils.getAllPathsDatasForScene = function(scene)   {
        var sceneDataArr = SmartVizX.Utils.getDataArrayFromSceneData(scene, 'PathDatas/Path');
        if (sceneDataArr && sceneDataArr.length > 0)    {
            var allPaths = [];
            var pathCount = sceneDataArr.length;
            for (var i = 0; i < pathCount; i++) {
                var currPathData = sceneDataArr[i];

                if (currPathData && currPathData.PathNode && currPathData.PathNode.length > 0)   {
                    var startNode = null;
                    var endNode = null;
                    if (currPathData.attributes.startNode && currPathData.attributes.endNode
                        && currPathData.attributes.startNode != "" && currPathData.attributes.endNode != "")   {

                        startNode = scene.getSceneNodeByName(currPathData.attributes.startNode);
                        endNode = scene.getSceneNodeByName(currPathData.attributes.endNode);
                    }

                    var speed = 0.0;
                    var acceleration = 0.0;
                    var distanceEpsilon = 0.0;

                    if (currPathData.attributes.followSpeed)   {
                        speed = SmartVizX.Utils.getFloatValue(currPathData.attributes.followSpeed);
                    }

                    if (currPathData.attributes.followAcceleration)   {
                        acceleration = SmartVizX.Utils.getFloatValue(currPathData.attributes.followAcceleration);
                    }

                    if (currPathData.attributes.distanceEpsilon)   {
                        distanceEpsilon = SmartVizX.Utils.getFloatValue(currPathData.attributes.distanceEpsilon);
                    }

                    var pathNodesArray = [];
                    var nodesCount = currPathData.PathNode.length;
                    for (var n = 0; n < nodesCount; n++)    {
                        var currNode = scene.getSceneNodeByName(currPathData.PathNode[n].attributes.sourceNode);
                        if (currNode)   {
                            pathNodesArray.push(currNode);
                        }
                    }

                    if (pathNodesArray.length > 0)  {
                        var newPath = new SmartVizX.Path(pathNodesArray, startNode, endNode, speed, acceleration, distanceEpsilon);
                        allPaths.push(newPath);
                    }
                }
            }

            return allPaths;
        }

        return null;
    }

    SmartVizX.Utils.getWalkthroughPathForScene = function(scene)   {
        var pathDatasArray = SmartVizX.Utils.getDataArrayFromSceneData(scene, 'WalkthroughPath');
        if (pathDatasArray && pathDatasArray.length > 0)  {
            var currPathData = pathDatasArray[0];
            if (currPathData && currPathData.PathNode && currPathData.PathNode.length > 0)   {

                var pathNodesArray = [];
                var nodesCount = currPathData.PathNode.length;
                for (var n = 0; n < nodesCount; n++)    {
                    var currNode = scene.getSceneNodeByName(currPathData.PathNode[n].attributes.sourceNode);
                    if (currNode)   {
                        pathNodesArray.push(currNode);
                    }
                }

                var speed = 0.0;
                var acceleration = 0.0;
                var distanceEpsilon = 0.0;

                if (currPathData.attributes.followSpeed)   {
                    speed = SmartVizX.Utils.getFloatValue(currPathData.attributes.followSpeed);
                }

                if (currPathData.attributes.followAcceleration)   {
                    acceleration = SmartVizX.Utils.getFloatValue(currPathData.attributes.followAcceleration);
                }

                if (currPathData.attributes.distanceEpsilon)   {
                    distanceEpsilon = SmartVizX.Utils.getFloatValue(currPathData.attributes.distanceEpsilon);
                }

                var newPath = new SmartVizX.Path(pathNodesArray, null, null, speed, acceleration, distanceEpsilon);

                return newPath;
            }
        }

        return null;
    }

    SmartVizX.Utils.getPath = function(pathArray, startNode, endNode)   {

        var pathCount = pathArray.length;
        for (var i = 0; i < pathCount; i++) {
            var currPath = pathArray[i];
            if (currPath.getStartNode() == startNode && currPath.getEndNode() == endNode)   {
                return currPath;
            }
        }

        return null;
    }

    SmartVizX.Utils.setAllPathDebugVisible = function(pathArray, visible)   {
        if (pathArray)  {
            var pathCount = pathArray.length;
            for (var i = 0; i < pathCount; i++) {
                var currPath = pathArray[i];
                currPath.setDebugPathVisible(visible);
            }
        }
    }

    SmartVizX.Utils.disposeAllPath = function(pathArray) {
        if (pathArray)  {
            var pathCount = pathArray.length;
            for (var i = 0; i < pathCount; i++) {
                var currPath = pathArray[i];
                currPath.dispose();
            }
        }
    }

    SmartVizX.Utils.isValidBackStateData = function(backStateData)  {
        if (backStateData && backStateData.state && backStateData.state != '' && backStateData.scene && backStateData.scene instanceof SmartVizX.Scene)    {
            return true;
        }
        return false;
    }

    SmartVizX.Utils.getDistToStop = function(speed, deccln)  {
        return (speed * speed)/ (2 * deccln);
    }

    SmartVizX.Utils.getDeacceleration = function(distance, speed)  {
        return (speed * speed)/(2 * distance);
    }

    SmartVizX.Utils.getGroundPosition = function(applicatoinInstance, position)  {
        var result = {};
        var project = applicatoinInstance.getProject();
        tempVec1.set(0.0, -1.0, 0.0);
        if (project.rayCast(position, tempVec1, result)) {
            if (result) {
                //console.log('Scene Node : ' + result['sceneNode'].tempName + ', posY : ' + result['position'].y);
                return result['position'];
            }
        }

        return position;
    }

    SmartVizX.Utils.hideEvetythingApartFromThis = function(application, exception)  {

        function hideEverything(currScene, exception, originalState) {
            if (currScene == null || currScene == undefined)
                return false;

            originalState.push({scene:currScene, visible:currScene.isVisible()});

            if (currScene == exception) {
                currScene.setVisible(true);
                return true;
            }
            else {
                currScene.setVisible(false);
            }

            var success = false;
            var childScenes = currScene.getAllChildScenes();
            if (childScenes && childScenes.length > 0)
            {
                var count = childScenes.length;
                for (var i = 0; i < count; i++)
                {
                    if (hideEverything(childScenes[i], exception, originalState))   {
                        currScene.setVisible(true);
                        success = true;
                    }
                }
            }

            return success;
        }

        var mainScene = application.getProject().getMainScene();
        var originalState = [];
        hideEverything(mainScene, exception, originalState);
        return originalState;
    }
})();

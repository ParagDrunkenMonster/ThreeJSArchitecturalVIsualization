'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

 (function() {
     var tempVec1 = new THREE.Vector3();
     var tempVec2 = new THREE.Vector3();
     var tempQuat1 = new THREE.Quaternion();
     var tempEuler1 = new THREE.Euler();

    SmartVizX.Map = function(mCont, app, vivizInput)   {
        SmartVizX.EventHandler.call(this);

        var mainContainer = mCont;
        var application = app;
        var inputHandler = vivizInput;
        var mapStyleElement;
        var mapContainer;
        var mainCamera;
        var mapThreeScene;
        var renderer;

        var currViVizScene;
        var mapGeometry;
        var mapNode;
        var mapMaterial;

        var backgroundGeometry;
        var backgroundTexture;
        var backgroundMaterial;
        var backgroundNode;

        var mapHeight = 20;
        var mapOffset = 1;
        var boarderSize = 1;
        var backgroundExtraSize = 0.0;
        var mapRotation = new THREE.Quaternion();
        var roomData = null;
        var buildingMapSceneNode = null;

        var prvTouchPosition = {x:-1, y:-1};
        var prvTouchPositionWorld = {x:-1, y:-1};
        var raycaster = new THREE.Raycaster();
        var touchPos = new THREE.Vector2();

        var width, height;

        var lastSelRoomID = -1;

        var scope = this;

        (function() {

            initStyleElement();

            mapContainer = document.createElement('div');
            mapContainer.name = 'MapStyleElement';
            mapContainer.id = 'MapStyleElement';
            mapContainer.style.width = mapHeight + '%';
            mapContainer.style.height = mapHeight + '%';

            var mainAspect = mainContainer.clientHeight/mainContainer.clientWidth;
            mapContainer.style.top = mapOffset + '%';
            mapContainer.style.right = mapOffset * mainAspect + '%';
            mapContainer.style.visibility = 'hidden';

            mainContainer.appendChild(mapContainer);

            mapContainer.style.border = mapContainer.clientHeight * boarderSize * 0.01 + 'px solid green';
            //mapContainer.style.borderColor = 'green';

            mainCamera = new THREE.OrthographicCamera( 0, mapContainer.clientWidth, mapContainer.clientHeight / 2, mapContainer.clientHeight / - 2, 0.01, 500 );
            mapThreeScene = new THREE.Scene();
            renderer = new THREE.WebGLRenderer({antialias: false});

            mapContainer.appendChild( renderer.domElement );

            renderer.setPixelRatio( window.devicePixelRatio );
            renderer.setSize( mapContainer.clientWidth, mapContainer.clientHeight );
            renderer.setClearColor( 0x000000 );

            mainCamera.position.set( 0, 0, -100 );

            var quat = new THREE.Quaternion();
            quat.setFromAxisAngle(new THREE.Vector3(0, 1.0, 0), Math.PI);

            mainCamera.quaternion.copy(quat);

            //tempVec1.set(0.0, 0.0, 1.0);
            //mapRotation.setFromAxisAngle(tempVec1, Math.PI);

            createBackground();
        })();

        function setEventListeners()    {
            mapContainer.addEventListener( 'mousedown', onTouchDown, false );
        	mapContainer.addEventListener( 'touchstart', onTouchDown, false );
            mapContainer.addEventListener( 'mousemove', onPointerMove, false );
            mapContainer.addEventListener( 'mouseup', onTouchUp, false );
            mapContainer.addEventListener( 'touchend', onTouchUp, false );

            inputHandler.addOnEvent('onPointerMove', onPointerMoveWorld);
            inputHandler.addOnEvent('onTouchUp', onTouchUpWorld);
        }

        function disposeEventListeners()    {
            mapContainer.removeEventListener( 'mousedown', onTouchDown, false );
            mapContainer.removeEventListener( 'touchstart', onTouchDown, false );
            mapContainer.removeEventListener( 'mouseup', onTouchUp, false );
            mapContainer.removeEventListener( 'touchend', onTouchUp, false );
            mapContainer.removeEventListener( 'mousemove', onPointerMove, false );

            inputHandler.removeOnEvent(onPointerMoveWorld);
            inputHandler.removeOnEvent(onTouchUpWorld);
        }

        function initStyleElement() {

            var head = document.head || document.getElementsByTagName('head')[0];

            if (head)   {
                mapStyleElement = document.createElement('style');
                mapStyleElement.id = 'VivizMAPStyleElement';

                var css = '#MapStyleElement {position:absolute; background-color:black; transition: width 200ms;}';// background css
                /*css += '#MapStyleElement:hover {-webkit-transition: all 200ms ease-in; -webkit-transform-origin: right top; -webkit-transform: scale(2);';
                css += '-ms-transition: all 200ms ease-in; -ms-transform-origin: right top; -ms-transform: scale(2);';
                css += '-moz-transition: all 200ms ease-in; -moz-transform: scale(2)';
                css += '#MapStyleElement:hover {width:50%}';*/

                mapStyleElement.type = 'text/css';
                if (mapStyleElement.styleSheet) {
                  mapStyleElement.styleSheet.cssText = css;
                } else  {
                  mapStyleElement.appendChild(document.createTextNode(css));
                }

                head.appendChild(mapStyleElement);
            }
        }

        function onWindowResize() {
            //console.log('On sindow resize : ' + mapContainer.clientWidth + ', ' + mapContainer.clientHeight);
            if (mapGeometry)    {
                mapGeometry.computeBoundingBox ();
                var bound = mapGeometry.boundingBox;
                var boundCenter = bound.center();

                var boundSize = bound.size();
                var changeInSize = (mapContainer.clientHeight - mapContainer.clientHeight * backgroundExtraSize)/boundSize.y;

                tempVec1.set(-boundCenter.x * changeInSize, -boundCenter.y * changeInSize, 0.0);
                mapNode.position.set(tempVec1.x, tempVec1.y, 0.0);
                mapNode.scale.set(changeInSize, changeInSize, 1.0);

                mapNode.updateMatrix();
                mapNode.updateMatrixWorld(true);

                mainCamera.left     = - mapContainer.clientWidth / 2;
                mainCamera.right    =   mapContainer.clientWidth / 2;
                mainCamera.top      =   mapContainer.clientHeight / 2;
                mainCamera.bottom   = - mapContainer.clientHeight / 2;

                var aspect = boundSize.x/boundSize.y;
                var mainAspect = mainContainer.clientHeight/mainContainer.clientWidth;

                mapContainer.style.top = mapOffset + '%';
                mapContainer.style.right = mapOffset * mainAspect + '%';
                mapContainer.style.width = (mapHeight * mainAspect * aspect) + '%';
                mapContainer.style.height = mapHeight + '%';
                mapContainer.style.border = mapContainer.clientHeight * boarderSize * 0.01 + 'px solid green';

                updateBackgroundSize(mapContainer.clientWidth, mapContainer.clientHeight);

                mainCamera.updateProjectionMatrix();
                renderer.setSize( mapContainer.clientWidth, mapContainer.clientHeight );

                width = mapContainer.clientWidth;
                height = mapContainer.clientHeight;
            }
        }

        function render() {
            if (scope.getEnabled() === false && buildingMapSceneNode)
                return;

            mapNode.updateMatrix();
            mapNode.updateMatrixWorld(true);

            renderer.render( mapThreeScene, mainCamera );

            if (width != mapContainer.clientWidth || height != mapContainer.clientHeight)   {
                onWindowResize();
            }
        }

        scope.Map_setBuildingMapVisibleInternal = function(visible) {
            if (buildingMapSceneNode)   {
                buildingMapSceneNode.setVisible(visible);
            }
        }

        scope.Map_updateInternal = function(delta_time) {
            if (scope.getEnabled() === false)
                return;

            render();
        }

        scope.Map_DisposeInternal = function()  {
            disposeEventListeners();
        }

        scope.Map_setEnabledInternal = function(enabled)    {
            mapContainer.style.visibility = enabled && buildingMapSceneNode?'visible':'hidden';

            if (enabled != scope.getEnabled()) {
                if (enabled && buildingMapSceneNode)    {
                    setEventListeners();
                    return true;
                }
                else {
                    disposeEventListeners();
                }
            }

            return false;
        }

        scope.Map_onWindowResizeInternal = function()  {
            if (mapGeometry)    {
                onWindowResize();
            }
        }

        scope.Map_setMapDataInternal = function(scene)   {
            /*tempQuat1.copy(scene.getWorldOrientation());
            tempEuler1.setFromQuaternion(tempQuat1, 'XYZ');
            tempVec1.set(0.0, 0.0, 1.0);

            mapRotation.setFromAxisAngle(tempVec1, tempEuler1.y);*/

            backgroundExtraSize = 0.0;
            roomData = null;
            var backgroundImage = null;
            buildingMapSceneNode = null;
            mapGeometry = null;
            var project = application.getProject();
            if (project)    {
                var sceneDataArr = SmartVizX.Utils.getDataArrayFromSceneData(scene, 'map');
                if (sceneDataArr && sceneDataArr.length > 0)    {
                    var mapData = sceneDataArr[0];

                    var mesh = mapData.attributes['mesh'];
                    if (mesh)   {
                        var geom = project.getMesh(mesh);

                        if (geom)   {
                            currViVizScene = scene;

                            var mapNodeName = mapData.attributes['mapSource'];
                            if (mapNodeName)    {
                                buildingMapSceneNode = currViVizScene.getSceneNodeByName(mapNodeName);
                                if (buildingMapSceneNode)    {
                                    if (buildingMapSceneNode.originalMaterialsDisposed == undefined) {
                                        buildingMapSceneNode.originalMaterialsDisposed = true;
                                        var materials = buildingMapSceneNode.getAllMaterials();
                                        if (materials)  {
                                            if (materials instanceof THREE.MultiMaterial)   {
                                                if (materials.materials)    {
                                                    for (var m = 0; m < materials.materials.length; m++)    {
                                                        materials.materials[m].dispose();
                                                    }
                                                }
                                            }
                                            else {
                                                materials.dispose();
                                            }
                                        }
                                    }
                                }
                            }

                            if (mapData.allRooms)   {
                                loadAllRooms(mapData.allRooms);
                            }

                            if (mapData.attributes['backgroundCaptureExtraSize']) {
                                backgroundExtraSize = mapData.attributes['backgroundCaptureExtraSize'];
                            }

                            if (mapData.attributes['background']) {
                                var imageName = mapData.attributes['background'];
                                backgroundImage = project.getImage(imageName);
                                if (backgroundImage == null || backgroundImage == undefined)    {
                                    function onImageLoaded(image, fileName, userData)    {
                                        backgroundImage = image;
                                        updateBackground(image);
                                        onWindowResize();
                                    }

                                    function onImageLoadFailed(error, fileName, userData)   {
                                        console.error('Map background image "' + fileName + '" load failed ' + error);
                                    }

                                    updateBackground(undefined);
                                    project.loadImage(imageName, onImageLoaded, onImageLoadFailed);
                                }
                                else {
                                    updateBackground(backgroundImage);
                                }
                            }

                            mapGeometry = geom;

                            if (mapNode == null)    {
                                mapNode = new THREE.Mesh();
                                mapThreeScene.add(mapNode);
                            }

                            createMapMaterials();

                            mapNode.geometry = geom;
                            mapNode.updateMorphTargets();

                            onWindowResize();
                        }
                    }
                }
            }
        }

        function createBackground() {
            if (backgroundNode == undefined)    {
                backgroundTexture = new THREE.Texture();
                backgroundTexture.repeat.set(1, 1);

                backgroundMaterial = new THREE.MeshBasicMaterial({color:'#ffffff'});
                backgroundMaterial.side = THREE.DoubleSide;
                backgroundMaterial.needsUpdate = true;

                backgroundGeometry = new THREE.PlaneGeometry(1, 1, 1, 1);
                backgroundNode = new THREE.Mesh(backgroundGeometry, backgroundMaterial);

                backgroundNode.position.set(0.0, 0.0, 1.0);
                //backgroundNode.scale.set(-1.0, 1.0, 1.0);
                backgroundNode.updateMatrix();

                backgroundNode.visible = true;

                mapThreeScene.add(backgroundNode);
                mapThreeScene.updateMatrix();
            }
        }

        function updateBackgroundSize(width, height)    {
            if (backgroundNode) {
                if (width && height)    {
                    backgroundNode.scale.set( -width, height, 1 );
                    backgroundNode.updateMatrix();
                }
            }
        }

        function updateBackground(background)    {
            if (backgroundNode) {
                if (background)    {
                    if (background != backgroundTexture.image)  {
                        backgroundTexture.image = background;
                        backgroundTexture.needsUpdate = true;
                        backgroundMaterial.map = backgroundTexture;
                        backgroundMaterial.needsUpdate = true;
                    }
                }
                else {
                    backgroundMaterial.map = undefined;
                    backgroundMaterial.needsUpdate = true;
                }
            }
        }

        function loadAllRooms(allRooms) {
            if (allRooms.room && allRooms.room.length > 0)  {
                var roomCount = allRooms.room.length;
                roomData = [];
                for (var i = 0; i < roomCount; i++) {
                    var currRoom = allRooms.room[i];
                    var vantagePoint = null;
                    if (currRoom.attributes.vantagePoint)   {
                        vantagePoint = currViVizScene.getSceneNodeByName(currRoom.attributes.vantagePoint);
                    }
                    var currData = {roomName:currRoom.attributes.roomName, vantagePoint:vantagePoint};
                    roomData.push(currData);
                }
            }
        }

        function createMapMaterials()   {

            if (roomData )   {
                if (mapNode.material)   {
                    if (mapNode.material instanceof THREE.MultiMaterial)    {
                        if (mapNode.material.materials) {
                            for (var i = 0; i < mapNode.material.materials.length; i++) {
                                if (mapNode.material.materials[i].map)  {
                                    mapNode.material.materials[i].map.dispose();
                                }
                                mapNode.material.materials[i].dispose();
                            }
                        }
                    }
                    else {
                        mapNode.material.dispose();
                        if (mapNode.material.map)   {
                            mapNode.material.map.dispose();
                        }
                    }
                }

                var matColor = '#00ff00';

                if (roomData.length >= 0 && roomData.length <= 1)   {
                    mapMaterial = new THREE.MeshBasicMaterial({color:matColor});
                    mapMaterial.transparent = true;
                    mapMaterial.opacity = 0.0;
                    buildingMapSceneNode.setMaterial(0, mapMaterial);
                }
                else {
                    var materials = [];
                    var roomCount = roomData.length;
                    for (var i = 0; i < roomCount; i++) {
                        var newMat = new THREE.MeshBasicMaterial({color:matColor});
                        newMat.transparent = true;
                        newMat.opacity = 0.0;
                        materials.push(newMat);
                        buildingMapSceneNode.setMaterial(i, newMat);
                    }

                    mapMaterial = new THREE.MultiMaterial(materials);
                }

                mapNode.material = mapMaterial;
            }
        }

        function onTouchDown(event)  {
            if ( scope.getEnabled() === false ) return;
        }

        function onTouchUp(event)   {
            if ( scope.getEnabled() === false ) return;

            var roomID = getRoom(mainCamera, mapNode, mapContainer, event.offsetX, event.offsetY);
            if (roomID >= 0 && roomID < roomData.length)    {
                scope.executeEventCallbacks('onRoomSelected', {roomID:roomID, vantagePoint:roomData[roomID].vantagePoint});
            }
        }

        function onTouchUpWorld(data)   {
            if ( scope.getEnabled() === false ) return;

            var roomID = getRoom(application.getCurrentCameraController().getCamera(), buildingMapSceneNode.getThreeNode(), mainContainer, data.x, data.y);
            if (roomID >= 0 && roomID < roomData.length)    {
                scope.executeEventCallbacks('onRoomSelected', {roomID:roomID, vantagePoint:roomData[roomID].vantagePoint});
            }
        }

        function onPointerMove(event)   {
            if ( scope.getEnabled() === false ) return;

            if (prvTouchPosition.x != event.offsetX || prvTouchPosition.y != event.offsetY) {
                if (prvTouchPosition.x >= 0 && prvTouchPosition.y >= 0)    {
                    highlightRoom(mainCamera, mapNode, mapContainer, event.offsetX, event.offsetY);
                }
                prvTouchPosition.x = event.offsetX;
                prvTouchPosition.y = event.offsetY;
            }
        }

        function onPointerMoveWorld(data)  {
            if ( scope.getEnabled() === false ) return;

            if (prvTouchPositionWorld.x != data.x || prvTouchPositionWorld.y != data.y) {
                if (prvTouchPositionWorld.x >= 0 && prvTouchPositionWorld.y >= 0)    {
                    highlightRoom(application.getCurrentCameraController().getCamera(), buildingMapSceneNode.getThreeNode(), mainContainer, data.x, data.y);
                }
                prvTouchPositionWorld.x = data.x;
                prvTouchPositionWorld.y = data.y;
            }
        }


        function highlightRoom(camera, highlightNode, container, posX, posY) {

            if (mapNode && mapNode.geometry && highlightNode.visible)   {
                var selectOpacity = 0.5;

                var roomID = getRoom(camera, highlightNode, container, posX, posY);
                if (roomID >= 0 && roomID < roomData.length)    {
                    application.getViVizUI().setInfoText(roomData[roomID].roomName);
                    setOpacityToRoom(roomID, selectOpacity);
                    if (lastSelRoomID != roomID)    {
                        scope.executeEventCallbacks('onHighlightRoom', {roomID:roomID, vantagePoint:roomData[roomID].vantagePoint, mapNode:mapNode});
                        setOpacityToRoom(lastSelRoomID, 0);
                    }
                }
                else {
                    if (lastSelRoomID >= 0 && lastSelRoomID < roomData.length)  {
                        setOpacityToRoom(lastSelRoomID, 0);
                    }
                }

                lastSelRoomID = roomID;
            }
        }

        function getRoom(camera, object, container, posX, posY)    {
            touchPos.x = ( posX / container.clientWidth ) * 2 - 1;
            touchPos.y = - ( posY / container.clientHeight ) * 2 + 1;

            raycaster.setFromCamera(touchPos, camera);

            var objects = [object];
            var intersects = raycaster.intersectObjects( objects );

            var selectOpacity = 0.5;

            if (intersects && intersects.length > 0) {
                return intersects[0].face.materialIndex;
            }

            return -1;
        }

        function setOpacityToRoom(roomID, opacity)  {
            if (mapNode.material instanceof THREE.MultiMaterial)  {
                if (roomID >= 0 && roomID < mapNode.material.materials.length) {
                    mapNode.material.materials[roomID].opacity = opacity;
                }
            }
            else {
                mapNode.material.opacity = opacity;
            }
        }
    }

    SmartVizX.Map.prototype = Object.create( SmartVizX.EventHandler.prototype );
    SmartVizX.Map.prototype.constructor = SmartVizX.Map;

    SmartVizX.Map.prototype.update = function(delta_time)  {
        SmartVizX.EventHandler.prototype.update.call(this, delta_time);
        this.Map_updateInternal(delta_time);
    }

    SmartVizX.Map.prototype.setEnabled = function(enabled) {
        if (this.Map_setEnabledInternal(enabled))   {
            SmartVizX.EventHandler.prototype.setEnabled.call(this, true);
        }
        else {
            SmartVizX.EventHandler.prototype.setEnabled.call(this, false);
        }
    }

    SmartVizX.Map.prototype.getEnabled = function() {
        return SmartVizX.EventHandler.prototype.getEnabled.call(this);
    }

    SmartVizX.Map.prototype.setMapData = function(scene) {
        this.Map_setMapDataInternal(scene);
    }

    SmartVizX.Map.prototype.dispose = function() {
        SmartVizX.EventHandler.prototype.dispose.call(this);
        this.Map_DisposeInternal();
    }

    SmartVizX.Map.prototype.onWindowResize = function() {
        this.Map_onWindowResizeInternal();
    }

    SmartVizX.Map.prototype.setBuildingMapVisible = function(visible) {
        this.Map_setBuildingMapVisibleInternal(visible);
    }
})();

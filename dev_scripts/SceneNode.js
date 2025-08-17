'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempVec2 = new THREE.Vector3(1, 1, 1);
    var tempQuat1 = new THREE.Quaternion();
    var tempMat1 = new THREE.Matrix4();
    var tempMat2 = new THREE.Matrix4();
    var cannonVec1 = new CANNON.Vec3(0.0, 0.0, 0.0);
    var cannonVec2 = new CANNON.Vec3(0.0, 0.0, 0.0);
    var cannonQuat1 = new CANNON.Quaternion();

    SmartVizX.SceneNode = function(hasGeom, phWorld)   {
        var threeNode = null;
        var cannonBody = null;
        var hasGeometry = hasGeom;
        var materialCount = 0;
        var physicsWorld = phWorld;
        var enablePhysics = false;
        var debugMesh = {};
        var physicsChanged = false;
        var displayText = '';
        var debugMeshVisible = true;
        var normalsComputed = false;
        var negativeScalingChecked = false;
        var dirtyMatrix = true;

        this.tempName = "";

        // Don't change these values from outside use setParent function, javascript doesn't allow me to implement it nicely :(
        // These are old code.. found a better way to do it. will change it later. Now too lazy to do it.
        this.parent = null;
        this.child = [];
        this.immediateChildScenes = [];

        var scope = this;

        if (hasGeometry)   {
            threeNode = new THREE.Mesh();
        }
        else {
            threeNode = new THREE.Object3D();
        }

        threeNode.matrixAutoUpdate = SmartVizX.Settings.enableAutoSceneUpdate;
        dirtyMatrix = true;

        threeNode['sceneNode'] = scope;

        scope.setName = function(name)   {
            threeNode.name = name;
            scope.tempName = name;
        }

        scope.getName = function(name)   {
            return threeNode.name;
        }

        scope.setGeometry = function(geometry)    {
            if (hasGeometry)    {
                threeNode.geometry.dispose();
                threeNode.geometry = geometry;
            }
        }

        scope.setMaterialCount = function(matCount)  {
            if (materialCount > 0)  {
                console.error('Material count can\'t changed dynamically later, can be only set once');
                return;
            }

            if (threeNode.material) {
                threeNode.material.dispose();
            }

            if (matCount > 1)   {
                threeNode.material = new THREE.MultiMaterial();

                for (var i = 0; i < matCount; i++)
                    threeNode.material.materials.push(new THREE.MeshLambertMaterial({color: SmartVizX.Utils.getRandomColor()}));
            }

            materialCount = matCount;
        }

        // Before setting material set material count
        scope.setMaterial = function(index, material)  {
            if (index >= 0 && index < materialCount)    {

                if (!normalsComputed && !(material instanceof THREE.MeshBasicMaterial))    {
                    if (material.lightMap == null || material.lightMap == undefined)  {
                        threeNode.geometry.computeFaceNormals();
                        threeNode.geometry.computeVertexNormals();
                    }
                    normalsComputed = true;
                }

                if (materialCount > 1)   {
                    threeNode.material.materials[index] = material;
                }
                else {
                    threeNode.material = material;
                }
            }
        }

        scope.getAllMaterials = function()  {
            return threeNode.material;
        }

        // this will enable only if physics is set
        scope.setPhysicsEnabled = function(enabled, applyToChild)  {
            if (enablePhysics != enabled)
            {
                if (cannonBody) {
                    if (enabled)  {
                        physicsWorld.addBody(cannonBody);
                    }
                    else {
                        physicsWorld.removeBody(cannonBody);
                    }

                    setDebugMeshVisible(enabled);
                }
            }

            if (applyToChild)   {
                var childCount = scope.child.length;
                for (var i = 0; i < childCount; i++)    {
                    scope.child[i].setPhysicsEnabled(enabled, applyToChild);
                }
            }

            enablePhysics = enabled;
        }

        scope.setPhysicsEnabledOnlyToChildNodes = function(enabled) {
            var childCount = scope.child.length;
            for (var i = 0; i < childCount; i++)    {
                scope.child[i].setPhysicsEnabled(enabled, true);
            }
        }

        //'radius' if present, it is either a cylinder or sphere
        //'height' if present with 'radius' then a cylinder otherwise sphere
        //'width' if present without the above then a cube
        //'width' and 'height' box with 'width' and 'height' and depth same as 'height'
        //'width', 'height' and 'depth' is a box
        //'material' physics material of the body
        //'mass' mass of the body
        //'fixedRotation' for fixed rotation
        //'offset' is offset position
        scope.addPhysics = function(parameters)    {
            var shape = null;
            var isShpere = false;
            if (parameters['radius'])   {
                var radius = parameters['radius'];
                if (parameters['height'])   {
                    var height = parameters['height'];
                    shape = new CANNON.Cylinder(radius, radius, height, 16);
                }
                else {
                    shape = new CANNON.Sphere(radius, 8, 8);
                    isShpere = true;
                }
            }
            else if (parameters['width'])   {
                var width = parameters['width']?parameters['width']:(parameters['height']?parameters['height']:(parameters['depth']?parameters['depth']:0.0));
                var height = parameters['height']?parameters['height']:(parameters['depth']?parameters['depth']:width);
                var depth = parameters['depth']?parameters['depth']:width;
                if (width > 0.0 && height > 0.0 && depth > 0.0)  {
                    shape = new CANNON.Box(new CANNON.Vec3(width, height, depth));
                }
            }

            if (cannonBody == null) {
                var mass = ('mass' in parameters)?parameters['mass']:1.0;
                var material = parameters['material']?parameters['material']:new CANNON.Material();
                var fixedRotation = parameters['fixedRotation']?parameters['fixedRotation']:false;

                var pos = threeNode.getWorldPosition();
                var rot = threeNode.getWorldQuaternion();

                cannonBody = new CANNON.Body({mass: mass, material: material, position: pos, quaternion:rot});
                cannonBody.linearDamping = 0.01;
                cannonBody.fixedRotation = fixedRotation;
                cannonBody.containerSceneNode = scope;

                if (enablePhysics)  {
                    physicsWorld.addBody(cannonBody);
                }
            }

            cannonVec1.set(0.0, 0.0, 0.0);
            if (parameters['offset'])
                cannonVec1.copy(parameters['offset']);

            var hasRotOffset = false;
            cannonQuat1.set(0.0, 0.0, 0.0, 1.0);
            if (parameters['rotOffset'])    {
                cannonQuat1.copy(parameters['rotOffset']);
                hasRotOffset = true;
            }

            if (hasRotOffset)   {
                cannonBody.addShape(shape, cannonVec1, cannonQuat1);
            }
            else {
                cannonBody.addShape(shape, cannonVec1);
            }


            if (isShpere == false)  {
                cannonBody.updateBoundingRadius();
                cannonBody.computeAABB();
            }
            dirtyMatrix = true;
            physicsChanged = true;
        }

        scope.setPhysicsStatic = function() {
            if (cannonBody != null || cannonBody != undefined)  {
                cannonBody.type = CANNON.Body.STATIC;
            }
        }

        scope.update = function(delta_time) {
            if (threeNode && threeNode.visible && scope.parent)    {
                if (dirtyMatrix && !SmartVizX.Settings.enableAutoSceneUpdate)   {
                    threeNode.updateMatrix();
                    threeNode.updateMatrixWorld(true);
                    dirtyMatrix = false;
                    physicsChanged = true;
                }
                updatePhysicsToThree();
                var childCount = scope.child.length;
                for (var i = 0; i < childCount; i++)    {
                    scope.child[i].update(delta_time);
                }

                var childSceneCount = scope.immediateChildScenes.length;
                for (var i = 0; i < childSceneCount; i++)   {
                    scope.immediateChildScenes[i].update(delta_time);
                }

                if (!negativeScalingChecked)    {
                    threeNode.updateMatrixWorld(true);
                    var det = threeNode.matrixWorld.determinant();
                    if (det < 0)    {
                        threeNode.flipBackFace = true;
                    }

                    negativeScalingChecked = true;
                }
            }
        }

         scope.checkLoading = function()    {
             if (threeNode && scope.parent)    {
                 var childCount = scope.child.length;
                 for (var i = 0; i < childCount; i++)    {
                     scope.child[i].checkLoading();
                 }

                 var childSceneCount = scope.immediateChildScenes.length;
                 for (var i = 0; i < childSceneCount; i++)   {
                     scope.immediateChildScenes[i].checkLoading();
                 }
             }
         }

        scope.getThreeNode = function() {
            return threeNode;
        }

        scope.getCannonBody = function()    {
            return cannonBody;
        }

        scope.setParent = function(newParent)  {
            if (newParent === scope.parent)
                return;

            if (scope.parent) {
                if (scope.parent instanceof SmartVizX.SceneNode)   {
                    var index = scope.parent.child.indexOf(scope);
                    if (index > -1) {
                        scope.parent.child.splice(index, 1);
                        scope.parent.getThreeNode().remove(threeNode);
                    }
                }
                // THREE Scene will be parent of only one SceneNode
                // RootSceneNode
                else if (scope.parent instanceof THREE.Scene)  {
                    scope.parent.remove(threeNode);
                }

                scope.parent = null;
            }

            if (newParent) {
                if (newParent instanceof SmartVizX.SceneNode)   {
                    newParent.child.push(scope);
                    newParent.getThreeNode().add(threeNode);
                }
                // THREE Scene will be parent of only one SceneNode
                // RootSceneNode
                else if (newParent instanceof THREE.Scene)  {
                    newParent.add(threeNode);
                }

                scope.parent = newParent;
            }
        }

        scope.setPosition = function(pos)    {
            threeNode.position.set(pos.x, pos.y, pos.z);
            if (cannonBody) {
                cannonBody.position.copy(threeNode.getWorldPosition());
            }
            dirtyMatrix = true;
        }

        scope.setOrientation = function(qtrnion)    {
            threeNode.quaternion.set(qtrnion.x, qtrnion.y, qtrnion.z, qtrnion.w);
            threeNode.updateMatrix();
            if (cannonBody) {
                var wQuat = threeNode.getWorldQuaternion();
                cannonBody.quaternion.set(wQuat.x, wQuat.y, wQuat.z, wQuat.w);
            }
            dirtyMatrix = true;
        }

        scope.getPosition = function()  {
            if (cannonBody && !physicsChanged) {
                tempVec1.copy(cannonBody.position);
            }
            else {
                tempVec1.copy(threeNode.position);
            }
            return tempVec1;
        }

        scope.getOrientation = function()   {
            if (cannonBody && !physicsChanged) {
                tempQuat1.copy(cannonBody.quaternion);
            }
            else {
                tempQuat1.copy(threeNode.quaternion);
            }
            return tempQuat1;
        }

        scope.getWorldPosition = function()  {
            if (cannonBody && !physicsChanged) {
                return new THREE.Vector3(cannonBody.position.x, cannonBody.position.y, cannonBody.position.z);
            }
            else {
                return threeNode.getWorldPosition();
            }
        }

        scope.getWorldOrientation = function()  {
            if (cannonBody && !physicsChanged) {
                return new THREE.Quaternion(cannonBody.quaternion.x, cannonBody.quaternion.y, cannonBody.quaternion.z, cannonBody.quaternion.w);
            }
            else {
                return threeNode.getWorldQuaternion();
            }
        }

        scope.setWorldPositionOrientation = function(position, quaternion)  {
            if (threeNode)  {
                tempVec1.copy(position);
                tempQuat1.set(0.0, 0.0, 0.0, 1.0);
                if (quaternion)
                    tempQuat1.copy(quaternion);
                tempVec2.set(1.0, 1.0, 1.0);

                if (threeNode.parent)   {
                    tempMat1.identity();
                    if (quaternion)	{
                        tempMat1.makeRotationFromQuaternion(quaternion);
                    }
                    tempMat1.setPosition(position);
                    tempMat2.getInverse(threeNode.parent.matrixWorld);
                    tempMat2.multiply(tempMat1);
                    tempMat2.decompose(tempVec1, tempQuat1, tempVec2);
                }

                threeNode.position.copy(tempVec1);
                if (cannonBody) {
                    cannonBody.position.copy(position);
                }
                if (quaternion)  {
                    threeNode.quaternion.copy(tempQuat1);
                    if (cannonBody && cannonBody.quaternion)  {
                        cannonBody.quaternion.copy(quaternion);
                    }
                }
            }
            dirtyMatrix = true;
        }

        scope.setScale = function(scale) {
            //TODO: scale is not done properly. since physics engine doesn't support scale. need to scale the box according to scale value;
            if (cannonBody) {
                /*if (!cannonBody.scale)  {
                    cannonBody.scale = new THREE.Vector3(1.0, 1.0, 1.0);
                }
                cannonBody.scale.set(scale.x, scale.y, scale.z);
                updatePhysicsToThree();*/
            }
            threeNode.scale.set(scale.x, scale.y, scale.z);
            dirtyMatrix = true;
        }

        scope.getWorldMatrixDet = function()    {
            return threeNode.matrixWorld.determinant();
        }

        scope.setVisible = function(visible)   {
            //TODO: need to also disable and enable physics
            threeNode.visible = visible;
        }

        scope.getVisible = function()    {
            return threeNode.visible;
        }

        scope.getChildNodeByName = function(childName)  {
            var count = scope.child.length;
            var tempThreeNode = threeNode;
            for (var i = 0; i < count; i++)
            {
                var currName = scope.child[i].getThreeNode().name;
                //console.log('Child Name : ' + currName);
                if (childName === currName)   {
                    return scope.child[i];
                }
            }

            return null;
        }

        scope.setDisplayText = function(dName)  {
            displayText = dName;
        }

        scope.getDisplayText = function()   {
            return displayText;
        }

        scope.setVelocity = function(velocity)   {
            if (cannonBody) {
                cannonBody.velocity.copy(velocity);
            }
        }

        scope.getVelocity = function()  {
            tempVec1.set(0.0, 0.0, 0.0);
            if (cannonBody) {
                tempVec1.copy(cannonBody.velocity);
            }
            return tempVec1;
        }

        scope.applyLocalImpulse = function(impulse, localPoint)   {
            if (cannonBody) {
                cannonVec1.copy(impulse);
                cannonVec2.set(0.0, 0.0, 0.0);
                if (localPoint) {
                    cannonVec2.copy(localPoint);
                }
                cannonBody.applyLocalImpulse(cannonVec1, cannonVec2);
            }
        }

        scope.setAllowSleep = function(allow)   {
            if (cannonBody) {
                cannonBody.allowSleep = allow;
            }
        }

        scope.updateMatrixWorld = function(force)   {
            if (threeNode)  {
                threeNode.updateMatrixWorld(force);
            }
        }

        scope.getThreeNode = function() {
            return threeNode;
        }

        scope.setCastReceiveShadow = function(castShadow, receiveShadow)    {
            threeNode.castShadow = SmartVizX.Settings.shadowMapEnabled && castShadow;
            threeNode.receiveShadow = SmartVizX.Settings.shadowMapEnabled && receiveShadow;
        }

        function createDebugPhysicsShape(shape)   {
            var mesh;
            switch(shape.type)  {
                case CANNON.Shape.types.SPHERE:
                    var sphere_geometry = new THREE.SphereGeometry( shape.radius, 8, 8);
                    mesh = new THREE.Mesh( sphere_geometry, SmartVizX.Settings.wireframeMaterial );
                    break;

                case CANNON.Shape.types.PLANE:
                    var geometry = new THREE.PlaneGeometry(10, 10, 4, 4);
                    mesh = new THREE.Object3D();
                    var submesh = new THREE.Object3D();
                    var ground = new THREE.Mesh( geometry, SmartVizX.Settings.wireframeMaterial );
                    ground.scale.set(100, 100, 100);
                    submesh.add(ground);

                    ground.castShadow = false;
                    ground.receiveShadow = false;

                    mesh.add(submesh);
                    break;

                case CANNON.Shape.types.BOX:
                    if (SmartVizX.Settings.debugBoxGeometry == null)    {
                        SmartVizX.Settings.debugBoxGeometry = new THREE.BoxGeometry( 1, 1, 1);
                    }
                    mesh = new THREE.Mesh( SmartVizX.Settings.debugBoxGeometry, SmartVizX.Settings.wireframeMaterial );
                    mesh.scale.set(shape.halfExtents.x * 2, shape.halfExtents.y * 2, shape.halfExtents.z * 2 );
                    break;

                case CANNON.Shape.types.CONVEXPOLYHEDRON:
                    var geo = new THREE.Geometry();

                    // Add vertices
                    for (var i = 0; i < shape.vertices.length; i++) {
                        var v = shape.vertices[i];
                        geo.vertices.push(new THREE.Vector3(v.x, v.y, v.z));
                    }

                    for(var i=0; i < shape.faces.length; i++){
                        var face = shape.faces[i];

                        // add triangles
                        var a = face[0];
                        for (var j = 1; j < face.length - 1; j++) {
                            var b = face[j];
                            var c = face[j + 1];
                            geo.faces.push(new THREE.Face3(a, b, c));
                        }
                    }
                    geo.computeBoundingSphere();
                    geo.computeFaceNormals();
                    mesh = new THREE.Mesh( geo, SmartVizX.Settings.wireframeMaterial  );
                    break;

                default:
                    throw "Visual type not recognized: " + shape.type;
            }

            return mesh;
        }

        function createDebugPhysics()   {
            if (SmartVizX.Settings.showDebugPhysics)    {
                var debugCreated = false;
                var wireframe = true;
                for (var l = 0; l < cannonBody.shapes.length; l++) {
                    var shape = cannonBody.shapes[l];
                    var currDebugMesh = debugMesh[l];
                    if (currDebugMesh)
                        continue;

                    var mesh = createDebugPhysicsShape(shape);

                    if (mesh)
                    {
                        mesh.receiveShadow = false;
                        mesh.castShadow = false;

                        var o = cannonBody.shapeOffsets[l];
                        var q = cannonBody.shapeOrientations[l];

                        var parentMesh = new THREE.Object3D();

                        mesh.position.set(o.x, o.y, o.z);
                        mesh.quaternion.set(q.x, q.y, q.z, q.w);
                        mesh.updateMatrix();

                        parentMesh.add(mesh);

                        debugMesh[l] = {mesh:parentMesh};
                        SmartVizX.Settings.debugMeshPool.addDebugMesh(parentMesh);
                        debugCreated = true;
                    }
                }

                return debugCreated;
            }

            return true;
        }

        function updatePhysicsToThree() {

            if (enablePhysics && physicsChanged && cannonBody)   {
                threeNode.updateMatrixWorld(true);
                var pos = threeNode.getWorldPosition();
                var quat = threeNode.getWorldQuaternion();

                cannonBody.position.copy(pos);
                cannonBody.quaternion.copy(quat);

                cannonBody.updateBoundingRadius();
                cannonBody.computeAABB();

                var created = createDebugPhysics();
                setDebugMeshVisible(debugMeshVisible);
                physicsChanged = false;
                updateDebugMeshTransform();

                SmartVizX.Settings.sceneNodePhysicsPositionUpdateCount++;
            }
            if (enablePhysics && cannonBody && cannonBody.mass > 0 && cannonBody.type != CANNON.Body.STATIC) {
                if (threeNode)  {
                    scope.setWorldPositionOrientation(cannonBody.position, cannonBody.quaternion);
                    updateDebugMeshTransform();
                    SmartVizX.Settings.sceneNodePositionUpdateCount++;
                }
            }

            //console.log(threeNode.name);
            SmartVizX.Settings.sceneNodeUpdateCount++;
        }

        function updateDebugMeshTransform() {
            if (debugMesh)  {
                for (var key in debugMesh) {
                    debugMesh[key].mesh.position.copy(cannonBody.position);
                }

                if (cannonBody.quaternion)	{
                    for (var key in debugMesh) {
                        debugMesh[key].mesh.quaternion.copy(cannonBody.quaternion);
                    }
                }
            }
        }

        function setDebugMeshVisible(visible)   {
            debugMeshVisible = visible;
            if (debugMesh)  {
                for (var key in debugMesh) {
                    debugMesh[key].mesh.visible = visible;
                }
            }
        }
    }
})();

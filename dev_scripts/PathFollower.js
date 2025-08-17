'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempVec2 = new THREE.Vector3();
    var tempVec3 = new THREE.Vector3();
    var tempQuat1 = new THREE.Quaternion();

    SmartVizX.PathFollower = function()   {
        SmartVizX.EventHandler.call(this);

        var followNode = null;
        var transformPath = null;
        var startFollowing = false;
        var currTargetNode = -1;
        var maxSpeed = 0;
        var acceleration = 0;
        var distanceEpsilon = 0;
        var currSpeed = 0.0;
        var currentNodeRotation = new THREE.Quaternion();
        var currentDirection = new THREE.Vector3();
        var totalDistToNextNode = 0.0;
        var stopping = false;
        var stoppingDeccln = 0.0;
        var startInd = 0;
        var totalDistance = 0;
        var reverse = false;

        var debugMesh;

        var scope = this;

        (function() {
            if (SmartVizX.Settings.showDebugPath)
            {
                var height = 0.5;
                var newCone = new THREE.CylinderGeometry( 0.125, 0.001, height, 8 );
                var coneMesh = new THREE.Mesh( newCone, SmartVizX.Settings.pathFollowerMaterial );

                tempVec1.set(0.0, 1.0, 0.0);
                tempVec2.set(0.0, 0.0, 1.0);
                tempQuat1.setFromUnitVectors(tempVec1, tempVec2);
                tempVec3.set(0.0, 0.0, height * 0.5);
                coneMesh.position.copy(tempVec3);
                coneMesh.quaternion.copy(tempQuat1);
                coneMesh.updateMatrix();

                debugMesh = new THREE.Object3D();
                debugMesh.add(coneMesh);

                SmartVizX.Settings.debugMeshPool.addDebugMesh(debugMesh);
            }
        })();

        scope.pathFollower_startFollowingInternal = function(path, options)   {
            //{currTargetNode:currTargetNode, reverse:reverse, currPosition:followNode.getWorldPosition(), currOrientation:followNode.getWorldOrientation() };
            followNode = options['followNode'];
            if (followNode && followNode instanceof SmartVizX.SceneNode) {
                transformPath = path;
                reverse = options['reverse']?options['reverse']:false;
                currSpeed = 0.0;
                maxSpeed = path.getFollowSpeed();
                acceleration = path.getFollowAcceleration();
                distanceEpsilon = path.getDistanceEpsilon();
                currTargetNode = options['currTargetNode']?options['currTargetNode']:(reverse?transformPath.getNodeCount():-1);
                stopping = false;
                totalDistance = path.getTotalDist();
                startInd = reverse?transformPath.getNodeCount() - 1:0;

                if (options['speed'] && options['speed'] > 0.0)   {
                    maxSpeed = options['speed'];
                }

                if (options['acceleratoin'] && options['acceleration'] > 0.0)   {
                    acceleration = options['acceleration'];
                }

                if (options['distanceEpsilon'] && options['distanceEpsilon'] > 0.0)   {
                    distanceEpsilon = options['distanceEpsilon'];
                }

                var incNode = true;

                if (options['currPosition'])    {
                    var pos = options['currPosition'];
                    tempQuat1.set(0.0, 0.0, 0.0, 1.0);
                    if (options['currOrientation']) {
                        tempQuat1.copy(options['currOrientation']);
                    }
                    followNode.setWorldPositionOrientation(pos, tempQuat1);
                    incNode = false;
                }
                else if (options['setToInitialPosOrt']) {
                    var nodeCount = transformPath.getNodeCount();
                    var targetSceneNode = reverse?transformPath.getNode(nodeCount - 1):transformPath.getNode(0);
                    followNode.setWorldPositionOrientation(targetSceneNode.getWorldPosition(), targetSceneNode.getWorldOrientation());
                }

                startFollowing = initNextTargetNode(incNode);
            }
        }

        scope.pathFollower_updateInternal = function(delta_time)    {
            if (startFollowing) {
                if (currentTargetReached())   {
                    scope.executeEventCallbacks('onNodeReached', {index:currTargetNode});
                    startFollowing = initNextTargetNode(true);
                    if (!startFollowing) {
                        scope.executeEventCallbacks('onPathEnd', null);
                        return;
                    }
                }

                if (stopping && currSpeed <= 0.0)   {
                    startFollowing = false;
                    scope.executeEventCallbacks('onPathEnd', null);
                    return;
                }

                var currAccl = acceleration;

                if (stopping)   {
                    currAccl = stoppingDeccln;
                }

                currSpeed += currAccl * delta_time;
                if (currSpeed > maxSpeed)   {
                    currSpeed = maxSpeed;
                }

                var targetSceneNode = transformPath.getNode(currTargetNode);

                tempVec1.copy(followNode.getWorldPosition());

                tempVec2.copy(currentDirection);
                tempVec2.multiplyScalar(currSpeed * delta_time);

                tempVec1.add(tempVec2);

                tempVec3.copy(targetSceneNode.getWorldPosition());
                tempVec3.sub(tempVec1);

                var currDist = tempVec3.length();
                var ratio = 0.0;
                if (totalDistToNextNode > 0.0)    {
                    ratio = 1.0 - currDist/totalDistToNextNode;
                }

                tempQuat1.copy(currentNodeRotation);
                tempQuat1.slerp(targetSceneNode.getWorldOrientation(), ratio);

                followNode.setWorldPositionOrientation(tempVec1, tempQuat1);

                if (stopping == false && ((!reverse && currTargetNode > 0) || (reverse && currTargetNode >= 0)) &&
                        ((!reverse && currTargetNode < transformPath.getNodeCount()) || (reverse && currTargetNode < (transformPath.getNodeCount() - 1)) )) {

                    var currIndex = reverse?currTargetNode + 1 : currTargetNode - 1;
                    var currNode = transformPath.getNode(currIndex);
                    var distFromStart = currNode.getWorldPosition().distanceTo(followNode.getWorldPosition());
                    /*if (currTargetNode == 0)    {
                        var p = 0;
                        p++;
                    }*/
                    if ((!reverse && currTargetNode > 0) || (reverse && currTargetNode >= 0)) {
                        distFromStart += transformPath.getDistBetween(startInd, currIndex);
                    }

                    //console.log('Dist from Start : ' + distFromStart + ', TotalDist : ' + totalDistance + ', target node : ' + currTargetNode);

                    if (distFromStart >= totalDistance * 0.5)   {
                        var distRemaining = totalDistance - distFromStart;
                        var distToStop = SmartVizX.Utils.getDistToStop(currSpeed, currAccl);
                        if (distToStop >= distRemaining)    {
                            stopping = true;
                            stoppingDeccln = -SmartVizX.Utils.getDeacceleration(distToStop, currSpeed);
                        }
                    }
                }

                updateDebugDraw();
            }
        }

        scope.pathFollower_setDebugFollowerVisibleInternal = function(visible)  {
            debugMesh.visible = visible;
        }

        scope.pathFollower_getCurrentDataInternal = function()  {
            var data = {currTargetNode:currTargetNode, reverse:reverse, currPosition:followNode.getWorldPosition(), currOrientation:followNode.getWorldOrientation() };

            return data;
        }

        function initNextTargetNode(incNode) {
            if (incNode)    {
                if (reverse)    {
                    currTargetNode--;
                }
                else {
                    currTargetNode++;
                }
            }
            var targetSceneNode = transformPath.getNode(currTargetNode);
            if (targetSceneNode)    {
                currentDirection.copy(targetSceneNode.getWorldPosition());
                currentDirection.sub(followNode.getWorldPosition());
                totalDistToNextNode = currentDirection.length();
                currentDirection.normalize();

                //if (currTargetNode == 0)    {
                    currentNodeRotation.copy(followNode.getWorldOrientation());
                //}
                /*else {
                    var currNode = transformPath.getNode(currTargetNode-1);
                    currentNodeRotation.copy(currNode.getWorldOrientation());
                }*/

                return true;
            }

            return false;
        }

        function currentTargetReached() {
            var targetSceneNode = transformPath.getNode(currTargetNode);

            tempVec1.copy(targetSceneNode.getWorldPosition());
            tempVec1.sub(followNode.getWorldPosition());

            var distanceLeft = tempVec1.length();
            if (distanceLeft <= distanceEpsilon || tempVec1.dot(currentDirection) <= 0.0)    {
                return true;
            }

            return false;
        }

        function updateDebugDraw()  {
            if (SmartVizX.Settings.showDebugPath && debugMesh)
            {
                debugMesh.position.copy(followNode.getWorldPosition());
                debugMesh.quaternion.copy(followNode.getWorldOrientation());
            }
        }
    }

    SmartVizX.PathFollower.prototype = Object.create( SmartVizX.EventHandler.prototype );
    SmartVizX.PathFollower.prototype.constructor = SmartVizX.PathFollower;

    SmartVizX.PathFollower.prototype.update = function(delta_time)  {
        SmartVizX.EventHandler.prototype.update.call(this, delta_time);
        this.pathFollower_updateInternal(delta_time);
    }

    SmartVizX.PathFollower.prototype.setEnabled = function(enabled) {
        SmartVizX.EventHandler.prototype.setEnabled.call(this, enabled);
    };

    SmartVizX.PathFollower.prototype.getEnabled = function() {
        return SmartVizX.EventHandler.prototype.getEnabled.call(this);
    };

    SmartVizX.PathFollower.prototype.dispose = function() {
        SmartVizX.EventHandler.prototype.dispose.call(this);
    };

    SmartVizX.PathFollower.prototype.startFollowing = function(path, options) {
        this.pathFollower_startFollowingInternal(path, options);
    };

    SmartVizX.PathFollower.prototype.setDebugFollowerVisible = function(visible)  {
        return this.pathFollower_setDebugFollowerVisibleInternal(visible);
    }

    SmartVizX.PathFollower.prototype.getCurrentData = function()  {
        return this.pathFollower_getCurrentDataInternal();
    }
})();

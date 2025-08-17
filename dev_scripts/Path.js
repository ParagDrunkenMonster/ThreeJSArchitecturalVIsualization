'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {
    var tempVec1 = new THREE.Vector3();
    var tempVec2 = new THREE.Vector3();
    var tempQuat1 = new THREE.Quaternion();

    var DEFAULT_SPEED = 0.5;
    var DEFAULT_ACCELERATION = 0.1;
    var DEFAULT_DIST_EPSILON = 0.005;

    SmartVizX.Path = function(nodesArray, strtNode, endNode, fllwSpd, fllwAcceln, distEpsilon)   {
        var pathNodes = nodesArray;
        var startNode = strtNode;
        var endNode = endNode;
        var followSpeed = fllwSpd && fllwSpd > 0.0?fllwSpd:DEFAULT_SPEED;
        var followAcceleration = fllwAcceln && fllwAcceln > 0.0?fllwAcceln:DEFAULT_ACCELERATION;
        var distanceEpsilon = distEpsilon && distEpsilon > 0.0?distEpsilon:DEFAULT_DIST_EPSILON;

        var debugMeshParent = null;
        var lineGeometry = null;
        var debugLine = null;
        var coneGeometries = null;
        var debugCones = null;
        var maxDist = 0.0;
        var distToNextNodeArray = null;

        var scope = this;

        (function() {
            if (SmartVizX.Settings.showDebugPath)   {
                if (debugMeshParent == null || debugMeshParent == undefined)    {
                    debugMeshParent = new THREE.Object3D();

                    tempVec1.set(0.0, 1.0, 0.0);
                    tempVec2.set(0.0, 0.0, 1.0);

                    tempQuat1.setFromUnitVectors(tempVec1, tempVec2);

                    var nodecount = pathNodes.length;
                    lineGeometry = new THREE.Geometry();
                    for (var i = 0; i < nodecount; i++) {
                        lineGeometry.vertices.push(pathNodes[i].getWorldPosition());
                        createDebugCone(pathNodes[i], tempQuat1);
                    }

                    debugLine = new THREE.Line(lineGeometry, SmartVizX.Settings.pathLineMaterial);

                    debugMeshParent.add(debugLine);

                    debugMeshParent.updateMatrix();

                    SmartVizX.Settings.debugMeshPool.addDebugMesh(debugMeshParent);
                    debugMeshParent.visible = false;
                }
            }
            computeDistances();
        })();

        function computeDistances() {
            if (distToNextNodeArray == null || distToNextNodeArray == undefined)    {
                maxDist = 0.0;
                distToNextNodeArray = [];
                var nodecount = pathNodes.length;
                for (var i = 0; i < nodecount - 1; i++) {
                    var currNode = pathNodes[i];
                    var nextNode = pathNodes[i+1];

                    tempVec1.copy(currNode.getWorldPosition());
                    tempVec2.copy(nextNode.getWorldPosition());

                    tempVec2.sub(tempVec1);

                    var distToNext = tempVec2.length();

                    distToNextNodeArray.push(distToNext);
                    maxDist += distToNext;
                }

                distToNextNodeArray.push(0);
            }
        }

        function createDebugCone(sceneNode, extraRot) {
            if (SmartVizX.Settings.showDebugPath)  {
                if (debugCones == null) {
                    debugCones = [];
                    coneGeometries = [];
                }

                var height = 0.5;
                var newCone = new THREE.CylinderGeometry( 0.125, 0.001, height, 8 );
                var newConeMesh = new THREE.Mesh( newCone, SmartVizX.Settings.pathConeMaterial );

                coneGeometries.push(newCone);
                debugCones.push(newConeMesh);

                tempVec1.copy(sceneNode.getWorldPosition());
                tempVec2.set(0.0, 0.0, 1.0);

                var rot = sceneNode.getWorldOrientation();
                tempVec2.applyQuaternion(rot);
                tempVec2.multiplyScalar(height * 0.5);
                tempVec1.add(tempVec2);

                rot.multiply(extraRot);

                newConeMesh.position.copy(tempVec1);
                newConeMesh.quaternion.copy(rot);

                newConeMesh.updateMatrix();

                debugMeshParent.add(newConeMesh);
            }
        }

        scope.getNodeCountInternal = function() {
            return pathNodes.length;
        }

        scope.getNodeInternal = function(index) {
            var nodeCount = pathNodes.length;
            if (index >= 0 && index < nodeCount)    {
                return pathNodes[index];
            }

            return null;
        }

        scope.getStartNodeInternal = function() {
            return startNode;
        }

        scope.getEndNodeInternal = function()   {
            return endNode;
        }

        scope.setDebugPathVisibleInternal = function(visible)   {
            if (debugMeshParent)    {
                debugMeshParent.visible = visible;
            }
        }

        scope.updateInternal = function(delta_time) {

        }

        scope.disposeInternal = function()  {

            if (debugMeshParent)    {
                SmartVizX.Settings.debugMeshPool.removeDebugMesh(debugMeshParent);

                lineGeometry.dispose();
                for (var i = 0; i < coneGeometries.length; i++) {
                    coneGeometries[i].dispose();
                }

                debugMeshParent = null;
                lineGeometry = null;
                debugLine = null;
                coneGeometries = null;
                debugCones = null;
            }
        }

        scope.getFollowSpeedInternal = function()   {
            return followSpeed;
        }

        scope.getFollowAccelerationInternal = function()    {
            return followAcceleration;
        }

        scope.getDistanceEpsilonInternal = function()   {
            return distanceEpsilon;
        }

        scope.getTotalDistInternal = function() {
            return maxDist;
        }

        scope.getDistBetweenInternal = function(startInd, endInd)   {
            if (distToNextNodeArray && startInd < distToNextNodeArray.length && endInd < distToNextNodeArray.length)    {
                var currStart = startInd <= endInd?startInd:endInd;
                var currEnd = startInd <= endInd?endInd:startInd;

                var distance = 0;

                for (var i = currStart; i < currEnd; i++)   {
                    distance += distToNextNodeArray[i];
                }

                return distance;
            }
            return 0.0;
        }
        //
    }

    SmartVizX.Path.prototype.getNodeCount = function()  {
        return this.getNodeCountInternal();
    }

    SmartVizX.Path.prototype.getNode = function(index)  {
        return this.getNodeInternal(index);
    }

    SmartVizX.Path.prototype.getStartNode = function()  {
        return this.getStartNodeInternal();
    }

    SmartVizX.Path.prototype.getEndNode = function()  {
        return this.getEndNodeInternal();
    }

    SmartVizX.Path.prototype.setDebugPathVisible = function(visible)  {
        return this.setDebugPathVisibleInternal(visible);
    }

    SmartVizX.Path.prototype.update = function(delta_time)  {
        return this.updateInternal(delta_time);
    }

    SmartVizX.Path.prototype.getFollowSpeed = function()  {
        return this.getFollowSpeedInternal();
    }

    SmartVizX.Path.prototype.getFollowAcceleration = function()  {
        return this.getFollowAccelerationInternal();
    }

    SmartVizX.Path.prototype.getDistanceEpsilon = function()  {
        return this.getDistanceEpsilonInternal();
    }

    SmartVizX.Path.prototype.getTotalDist = function()  {
        return this.getTotalDistInternal();
    }

    SmartVizX.Path.prototype.getDistBetween = function(startInd, endInd)  {
        return this.getDistBetweenInternal(startInd, endInd);
    }

    SmartVizX.Path.prototype.dispose = function()  {
        return this.disposeInternal();
    }
})();

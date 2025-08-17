'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.Settings = {};

SmartVizX.Settings.mediaPath = 'media/';
SmartVizX.Settings.meshFilePath = 'media/mesh/';
SmartVizX.Settings.materialFilePath = 'media/material/';
SmartVizX.Settings.textureFilePath = 'media/texture/';
SmartVizX.Settings.maxMaterialCountPerMesh = 20;
SmartVizX.Settings.loadFromBundle = true;
SmartVizX.Settings.enableAutoSceneUpdate = true;
SmartVizX.Settings.showDebugPhysics = false;
SmartVizX.Settings.enableDebugRays = false;
SmartVizX.Settings.raycastInDebugCameraWithLastMainCameraRay = false;
SmartVizX.Settings.enableRaycastintInDebugCamera = false;
SmartVizX.Settings.showDebugPath = false;
SmartVizX.Settings.showDebugShadowMapHelper = false;
SmartVizX.Settings.wireframeMaterial = new THREE.MeshBasicMaterial({color:'#ff0000', wireframe:true});
SmartVizX.Settings.pathLineMaterial = new THREE.LineBasicMaterial({color:'#00ff00'});
SmartVizX.Settings.pathConeMaterial = new THREE.MeshBasicMaterial({color:'#0000ff', wireframe:true});
SmartVizX.Settings.pathFollowerMaterial = new THREE.MeshBasicMaterial({color:'#ff0000', wireframe:true});
SmartVizX.Settings.worldPhysicsMaterial = new CANNON.Material();
SmartVizX.Settings.characterMaterial = new CANNON.Material();
SmartVizX.Settings.worldCharacterContactMaterial = new CANNON.ContactMaterial(SmartVizX.Settings.worldPhysicsMaterial, SmartVizX.Settings.characterMaterial, { friction: 0.0, restitution: 0.0 });
SmartVizX.Settings.debugBoxGeometry = null;
SmartVizX.Settings.debugMeshPool = null;
SmartVizX.Settings.maxColliderCountPerNode = 4;
SmartVizX.Settings.totalVertexCountLoaded = 0;
SmartVizX.Settings.shadowMapEnabled = false;

// don't change the values.. using for debug
SmartVizX.Settings.sceneNodeUpdateCount = 0;
SmartVizX.Settings.sceneNodePositionUpdateCount = 0;
SmartVizX.Settings.sceneNodePhysicsPositionUpdateCount = 0;

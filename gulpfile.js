var gulp = require('gulp'),
    gp_concat = require('gulp-concat'),
    gp_rename = require('gulp-rename'),
    gp_uglify = require('gulp-uglify');
    gp_obfuscator = require('gulp-obfuscate');

gulp.task('default', ['viviz-minify', 'three-minify', 'loader-minify']);

// ---------------------------------------------------------------------------------------
// viviz-minify
// ---------------------------------------------------------------------------------------
var sourceFiles = ['dev_scripts/DebugMeshPool.js'
		, 'dev_scripts/Settings.js'
		, 'dev_scripts/Utils.js'
		, 'dev_scripts/ImageManager.js'
		, 'dev_scripts/MaterialManager.js'
		, 'dev_scripts/MeshManager.js'
		, 'dev_scripts/BinaryLoader.js'
		, 'dev_scripts/SceneNode.js'
		, 'dev_scripts/CharacterController.js'
		, 'dev_scripts/Scene.js'
		, 'dev_scripts/Project.js'
		, 'dev_scripts/EventHandler.js'
		, 'dev_scripts/Light.js'
		, 'dev_scripts/Sky.js'
		, 'dev_scripts/Map.js'
		, 'dev_scripts/Path.js'
		, 'dev_scripts/PathFollower.js'
		, 'dev_scripts/ViViZInputHandler.js'
		, 'dev_scripts/CameraController.js'
		, 'dev_scripts/DebugCameraController.js'
		, 'dev_scripts/State.js'
		, 'dev_scripts/StateMachine.js'
		, 'dev_scripts/MainViewState.js'
		, 'dev_scripts/BuildingViewState.js'
		, 'dev_scripts/FloorViewState.js'
		, 'dev_scripts/ApartmentViewState.js'
		, 'dev_scripts/WalkthroughState.js'
		, 'dev_scripts/FreeApartmentWalkState.js'
		, 'dev_scripts/BalconyViewState.js'
		, 'dev_scripts/ViViZCameraController.js'
		, 'dev_scripts/ViViZUI.js'
		, 'dev_scripts/ApplicationSceneData.js'
		, 'dev_scripts/Application.js'];

var jsDest = 'scripts_min';

gulp.task('viviz-minify', function() {
    return gulp.src(sourceFiles)
		.pipe(gp_concat('viviz.min.js'))
        .pipe(gp_uglify())
        //.pipe(gp_obfuscator())
        .pipe(gulp.dest(jsDest));

});

// ---------------------------------------------------------------------------------------
// three-minify
// ---------------------------------------------------------------------------------------
var threeDest = jsDest + '/library';
var threeUtils = ['dev_scripts/cannon/cannon.js'
        , 'dev_scripts/threejs/three.js'
		, 'dev_scripts/threejs/SkyShader.js'
		, 'dev_scripts/threejs/ShadowMapViewer.js'
		, 'dev_scripts/threejs/UniformsUtils.js'
		, 'dev_scripts/threejs/UnpackDepthRGBAShader.js'];

gulp.task('three-minify', function() {

    return gulp.src(threeUtils)
		.pipe(gp_concat('library.min.js'))
        .pipe(gp_uglify())
        //.pipe(gp_obfuscator())
        .pipe(gulp.dest(threeDest));

});

// ---------------------------------------------------------------------------------------
// loader-minify
// ---------------------------------------------------------------------------------------
var loaderDest = 'scripts'
var loaderFiles = ['dev_scripts/jszip/lzma-d.js'
            , 'dev_scripts/jszip/jszip.js'
            , 'dev_scripts/HttpFileLoader.js'
            , 'dev_scripts/SZLoader.js'
            , 'dev_scripts/EntryPoint.js'];

gulp.task('loader-minify', function() {
    return gulp.src(loaderFiles)
		.pipe(gp_concat('loader.min.js'))
        .pipe(gp_uglify())
        //.pipe(gp_obfuscator())
        .pipe(gulp.dest(loaderDest));

});

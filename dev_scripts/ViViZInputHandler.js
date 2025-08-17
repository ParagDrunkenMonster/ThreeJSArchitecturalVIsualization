'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.ViViZInputHandler = function(domElement)   {
    SmartVizX.EventHandler.call(this);

    //
	// internals
	//

    var EventFlags = {
        Forward : 1 << 0,
        Backward : 1 << 1,
        Right : 1 << 2,
        Left : 1 << 3
    }

    var prvTouchPosition = {x:-1, y:-1};

    var domElement = ( domElement !== undefined ) ? domElement : document;

    var lMouseDown = false;

    var currKeyEventsType = 0;

	var scope = this;

    var mouseButtons = { LEFT: THREE.MOUSE.LEFT};

    domElement.addEventListener( 'mousedown', onTouchDown, false );
	domElement.addEventListener( 'touchstart', onTouchDown, false );
    domElement.addEventListener( 'mousemove', onPointerMove, false );
    domElement.addEventListener( 'mouseup', onTouchUp, false );
    domElement.addEventListener( 'touchend', onTouchUp, false );

    window.addEventListener( 'keydown', onKeyDown, false );
    window.addEventListener( 'keyup', onKeyUp, false );

    function onTouchDown(event)  {
        if ( scope.getEnabled() === false ) return;

		//event.preventDefault();

		if ( event.button === mouseButtons.LEFT ) {
            lMouseDown = true;
        }
    }

    function onTouchUp(event)   {

        if ( scope.getEnabled() === false ) return;

        if ( event.button === mouseButtons.LEFT ) {
            lMouseDown = false;
        }

        scope.executeEventCallbacks('onTouchUp', { x: event.offsetX, y: event.offsetY });
    }

    function onPointerMove(event)   {

        if ( scope.getEnabled() === false ) return;

        if (prvTouchPosition.x != event.offsetX || prvTouchPosition.y != event.offsetY) {
            if (prvTouchPosition.x >= 0 && prvTouchPosition.y >= 0)    {
                var deltaX = event.offsetX - prvTouchPosition.x;
                var deltaY = event.offsetY - prvTouchPosition.y;
                scope.executeEventCallbacks('onPointerMove', { x: event.offsetX, y: event.offsetY, deltaX: deltaX, deltaY: deltaY});
                if(lMouseDown)  {
                    scope.executeEventCallbacks('onLookAround', { x: event.offsetX, y: event.offsetY, deltaX: deltaX, deltaY: deltaY});
                }
            }
            prvTouchPosition.x = event.offsetX;
            prvTouchPosition.y = event.offsetY;
        }
    }

    function onKeyDown(event)    {
        if ( scope.getEnabled() === false ) return;

        scope.executeEventCallbacks('onKeyDown', { keyCode:event.keyCode });

        if (event.keyCode == 87)  {//w keyCode
            currKeyEventsType = currKeyEventsType | EventFlags.Forward;
            //scope.executeEventCallbacks('onMoveForward');
        }

        if (event.keyCode == 83)    {//s keyCode
            currKeyEventsType = currKeyEventsType | EventFlags.Backward;
            //scope.executeEventCallbacks('onMoveBackward');
        }

        if (event.keyCode == 65)    {//a keyCode
            currKeyEventsType = currKeyEventsType | EventFlags.Left;
            //scope.executeEventCallbacks('onMoveLeft');
        }

        if (event.keyCode == 68)    {//d keyCode
            currKeyEventsType = currKeyEventsType | EventFlags.Right;
            //scope.executeEventCallbacks('onMoveRight');
        }
    }

    function onKeyUp(event)  {
        if ( scope.getEnabled() === false ) return;

        scope.executeEventCallbacks('onKeyUp', { keyCode:event.keyCode });

        //handleDebugKeyUpEvents(event);

        if (event.keyCode == 87)  {//w keyCode
            currKeyEventsType = currKeyEventsType ^ EventFlags.Forward;
        }

        if (event.keyCode == 83)    {//s keyCode
            currKeyEventsType = currKeyEventsType ^ EventFlags.Backward;
        }

        if (event.keyCode == 65)    {//a keyCode
            currKeyEventsType = currKeyEventsType ^ EventFlags.Left;
        }

        if (event.keyCode == 68)    {//d keyCode
            currKeyEventsType = currKeyEventsType ^ EventFlags.Right;
        }
    }

    scope.disposeInternal = function() {
        domElement.removeEventListener( 'mousedown', onTouchDown, false );
        domElement.removeEventListener( 'touchstart', onTouchDown, false );

        domElement.removeEventListener( 'mouseup', onTouchUp, false );
        domElement.removeEventListener( 'touchend', onTouchUp, false );

        domElement.removeEventListener( 'mousemove', onPointerMove, false );

        window.removeEventListener( 'keydown', onKeyDown, false );
        window.removeEventListener( 'keyup', onKeyUp, false );
    }

    scope.updateInternal = function(delta_time) {
        if ( scope.getEnabled() === false ) return;

        if (currKeyEventsType & EventFlags.Forward)  {
            scope.executeEventCallbacks('onMoveForward');
        }

        if (currKeyEventsType & EventFlags.Backward)    {
            scope.executeEventCallbacks('onMoveBackward');
        }

        if (currKeyEventsType & EventFlags.Left)    {
            scope.executeEventCallbacks('onMoveLeft');
        }

        if (currKeyEventsType & EventFlags.Right)    {
            scope.executeEventCallbacks('onMoveRight');
        }
    }

    function handleDebugKeyUpEvents(event)  {
        switch (event.keyCode)  {
            case 39:
            {
                scope.executeEventCallbacks('onNext');
            }
            break;

            case 37:
            {
                scope.executeEventCallbacks('onPrevious');
            }
            break;

            case 66:
            {
                scope.executeEventCallbacks('onBack');
            }
            break;

            case 65://A keyCode
            {
                scope.executeEventCallbacks('onAerialView');
            }
            break;

            case 72://H keyCode
            {
                scope.executeEventCallbacks('onGoHome');
            }
            break;

            case 49://1 keyCode
            {
                scope.executeEventCallbacks('enableSceneMode', {mode:0});
            }
            break;

            case 50://2 keyCode
            {
                scope.executeEventCallbacks('enableSceneMode', {mode:1});
            }
            break;

            case 84://t keyCode
            {
                scope.executeEventCallbacks('onStartTour');
            }
            break;

            case 80://p keyCode
            {
                scope.executeEventCallbacks('showBalcony');
            }
            break;
        }
    }
}

SmartVizX.ViViZInputHandler.prototype = Object.create( SmartVizX.EventHandler.prototype );
SmartVizX.ViViZInputHandler.prototype.constructor = SmartVizX.ViViZInputHandler;

SmartVizX.ViViZInputHandler.prototype.update = function(delta_time)  {
    SmartVizX.EventHandler.prototype.update.call(this, delta_time);
    this.updateInternal(delta_time);
}

SmartVizX.ViViZInputHandler.prototype.dispose = function() {
    SmartVizX.EventHandler.prototype.dispose.call(this);
    this.disposeInternal();
};

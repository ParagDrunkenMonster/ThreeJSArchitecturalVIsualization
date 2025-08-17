'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.State = function(name)   {
    this.name = name;
    this.stateMachine = null;
}

SmartVizX.State.prototype.enterState = function(prvState, data)    {

}

SmartVizX.State.prototype.exitState = function(nextState)  {

}

SmartVizX.State.prototype.update = function(delta_time)  {

}

SmartVizX.State.prototype.isRunning = function()  {
    return true;
}

SmartVizX.State.prototype.changeState = function(state, data)  {
    if (this.stateMachine)
        this.stateMachine.changeState(state, data);
    else
        console.log('Unable to change state');
}

SmartVizX.State.prototype.canChangeState = function(nextStateName, stateData)  {
    if (this.stateMachine)
        return this.stateMachine.canChangeState(nextStateName, stateData);

    return false;
}

SmartVizX.State.prototype.canStartState = function(stateData)  {
    return true;
}

SmartVizX.State.prototype.isState = function(stateName)  {
    return this.name == stateName;
}

SmartVizX.State.prototype.getName = function()  {
    return this.name;
}

'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.StateMachine = function()   {
    this.states = {};
    this.currState = null;
}

SmartVizX.StateMachine.prototype.addState = function(state) {
    if (state.stateMachine != null) {
        console.error("One state can't be in multiple state machine, please remove it from current state machine");
        return;
    }

    if (state.name == null || state.name === '')    {
        console.error("State should have a name");
        return;
    }

    this.states[state.name] = state;
    state.stateMachine = this;
}

SmartVizX.StateMachine.prototype.removeState = function(state) {
    delete this.states[state.name];
    state.stateMachine = null;
}

SmartVizX.StateMachine.prototype.update = function(delta_time) {
    if (this.currState)
        this.currState.update(delta_time);
}

SmartVizX.StateMachine.prototype.changeState = function(stateName, stateData) {
    var stateChanged = false;
    if (stateName in this.states)   {
        if (this.states[stateName]) {
            if (this.currState)  {
                this.currState.exitState(this.states[stateName]);
            }
            this.states[stateName].enterState(this.currState, stateData);
            this.currState = this.states[stateName];
            stateChanged = true;
        }
    }

    if (stateChanged === false) {
        console.log('Unable to change state');
    }
}

SmartVizX.StateMachine.prototype.canChangeState = function(nextStateName, stateData)  {
    if (nextStateName in this.states)   {
        if (this.states[nextStateName]) {
            return this.states[nextStateName].canStartState(stateData);
        }
    }
    return false;
}

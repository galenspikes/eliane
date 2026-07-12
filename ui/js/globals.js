/* GLOBAL STUFF */

/* UI STUFF */
const textArea = document.querySelector("textarea");
const playButton = document.querySelector(".play");
const stopButton = document.querySelector(".stop");
const renderButton = document.querySelector(".render");
const metersLeft = document.querySelectorAll(".meter:first-child div");
const metersRight = document.querySelectorAll(".meter:last-child div");
const errorLog = document.querySelector(".info p");
const zoomButtons = document.querySelectorAll(".font-size button");
const positionBar = document.querySelector(".position-bar div");
const positionReadout = document.querySelector(".position-readout");
const volumeSlider = document.querySelector(".master .volume");
const exampleSelect = document.querySelector(".example-select");
const scoreSelect = document.querySelector(".score-select");
const saveScoreButton = document.querySelector(".score-actions .save");
const deleteScoreButton = document.querySelector(".score-actions .delete");


/* SYSTEM STUFF */

const sequence = [];//this will hold all the event objects
//event object --> { functionName : "nameAsString", wait : 1000, args : { a : 1, b : 2 } }
//wait time is in milliseconds

//GLOBALS for the sequence, will be reset by the interpreter each time the sequence is populated

let bpm = 1000; //our default value for PULSE: 60 bpm

let wait = 0; //this will track the current wait time, and will be reset everytime we push an event into the sequence array

let variables = {
    random : 0 //this will hold any vallue generated with the aZRotate function located in context_utilities.js
};//we'll store here all the declared variables for the sequence


let sequenceIndex = 0;//where we are in the sequence

let functions = null;//will be an object we'll populate in the functions_register.js file

let utilities = [];//we'll populate this in the context_utilities.js file as we add function utilities to éliane
/*
    utilities must be registered this way --> { name : 'the_name', function : theFunction }
*/
let samples = []; //this will store the sound buffers to be played as samples, those samples will be loaded in app.js

function reportError(msg) {
    errorLog.classList.add("error");
    errorLog.innerText = msg;
}

let currentEventIndex = -1;//index of the last executed event, -1 before playback; read by the position display in app.js

const runtime = createElianeBrowserRuntime({
    reportError,
    getFunctions: () => functions,
    getSequence: () => sequence,
    onEvent: (index) => {
        currentEventIndex = index;
    }
});

/*
nextFunction
This function receives the next event in the sequence and executes it. All registered functions MUST HAVE this mechanism implemented

This event is an object with a function name, a wait time, an object of arguments and the CURRENT bpm
{ functionName : "exampleFunction", wait : 1000, args : { a : 1, b : 2 }, bpm }

*/
function nextFunction(next){
    runtime.dispatchNext(next);
}

//sequenceStart --> this function kickstarts the sequence
function sequenceStart(){
    runtime.start();
}





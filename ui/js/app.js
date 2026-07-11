//UI user mechanics go here

let pieceTotalMs = 0;//scored time of the piece's last event, set on each compile
let pieceEventCount = 0;

function startPlaying(){
    errorLog.classList.remove("error");
    errorLog.innerHTML = 'Welcome to éliane! just press play to execute the silly example on the left, or check the docs to make your own music. For more examples you can go <a href="https://github.com/jgms/construye-un-castillo" target="_blank">here</a>.';
    try{
        const compiled = elianeCompile(textArea.value);
        pieceTotalMs = compiled.timeline.length ? compiled.timeline[compiled.timeline.length - 1].starts_at_ms : 0;
        pieceEventCount = compiled.event_count;
        currentEventIndex = -1;
        context.resume();//resume the context
        setTimeout(sequenceStart,250);//give the context a little time to properly wake up

    }catch(error){
        errorLog.classList.add("error");
        let errorSplit = error.toString().split(":");
        let errorMsg = errorSplit[1].trim() + ( errorSplit[2] ? `:${errorSplit[2]}` : "" );
        errorLog.innerText = errorMsg;
    }
}

function stopPlaying(){
    runtime.stop();//halts the sequence: the runtime owns and clears its own timers

    //some instruments schedule their own timeouts outside the runtime (e.g. simple_sequence),
    //so we keep the global sweep as a fallback until they go through the scheduler too
    let test = setTimeout(() => {},1);
    for(let i = 0; i <= test; i++){
        clearTimeout(i);
    }
}

/* playback position display (the bar + readout under the transport buttons) */

function formatClock(ms){
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2,"0")}`;
}

function updatePositionDisplay(){
    if(pieceEventCount > 0){
        const positionMs = Math.min(runtime.getPositionMs(), pieceTotalMs);
        const progress = pieceTotalMs > 0 ? positionMs / pieceTotalMs : 1;
        positionBar.style.width = (progress * 100) + "%";
        const eventNumber = Math.min(currentEventIndex + 1, pieceEventCount);
        positionReadout.innerText = `${formatClock(positionMs)} / ${formatClock(pieceTotalMs)} · event ${eventNumber}/${pieceEventCount}`;
    }
    requestAnimationFrame(updatePositionDisplay);
}
updatePositionDisplay();

/* master volume: squared taper for a natural feel, smoothed to avoid zipper noise */
volumeSlider.addEventListener("input", () => {
    const level = volumeSlider.value / 100;
    masterVolume.gain.setTargetAtTime(level * level, context.currentTime, 0.02);
});

/* saved scores: named drafts kept in localStorage (the browser is a studio, not a scratchpad) */

const SCORES_STORAGE_KEY = "eliane.scores";

function loadSavedScores(){
    try{
        return JSON.parse(localStorage.getItem(SCORES_STORAGE_KEY)) || {};
    }catch{
        return {};
    }
}

function persistSavedScores(scores){
    try{
        localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(scores));
        return true;
    }catch{
        reportError("couldn't save: this browser is blocking local storage.");
        return false;
    }
}

function refreshScoreList(selectedName){
    const scores = loadSavedScores();
    scoreSelect.innerHTML = '<option value="">saved scores…</option>';
    Object.keys(scores).sort().forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.innerText = name;
        scoreSelect.appendChild(option);
    });
    scoreSelect.value = selectedName || "";
}

saveScoreButton.addEventListener("click", () => {
    const name = (window.prompt("name this score:", scoreSelect.value) || "").trim();
    if(!name){
        return;
    }
    const scores = loadSavedScores();
    if(scores[name] && name !== scoreSelect.value && !window.confirm(`'${name}' already exists, overwrite it?`)){
        return;
    }
    scores[name] = { code: textArea.value, saved_at: new Date().toISOString() };
    if(persistSavedScores(scores)){
        refreshScoreList(name);
    }
});

scoreSelect.addEventListener("change", () => {
    const saved = loadSavedScores()[scoreSelect.value];
    if(saved){
        textArea.value = saved.code;
    }
});

deleteScoreButton.addEventListener("click", () => {
    const name = scoreSelect.value;
    if(!name || !window.confirm(`delete '${name}'?`)){
        return;
    }
    const scores = loadSavedScores();
    delete scores[name];
    if(persistSavedScores(scores)){
        refreshScoreList("");
    }
});

refreshScoreList("");

/* keyboard transport: ctrl/cmd+enter --> play, esc --> stop */
document.addEventListener("keydown", (event) => {
    if((event.ctrlKey || event.metaKey) && event.key === "Enter"){
        event.preventDefault();
        startPlaying();
    }
    if(event.key === "Escape"){
        stopPlaying();
    }
});

/* offline render: bounce the score to a WAV download */

let rendering = false;

async function renderToFile(){
    if(rendering){
        return;
    }
    rendering = true;
    stopPlaying();//rendering recompiles the shared sequence, so a running piece must yield
    errorLog.classList.remove("error");
    errorLog.innerText = "rendering…";
    renderButton.disabled = true;
    try{
        const rendered = await renderScoreOffline(textArea.value);
        const wav = window.elianeWavEncode.encodeWavArrayBuffer(rendered);
        const blob = new Blob([wav], { type : "audio/wav" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = (scoreSelect.value || "eliane") + ".wav";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);//let the download claim the blob first
        errorLog.innerText = `rendered ${formatClock(rendered.duration * 1000)} to ${link.download}`;
    }catch(error){
        errorLog.classList.add("error");
        let errorSplit = error.toString().split(":");
        let errorMsg = errorSplit[1] ? errorSplit[1].trim() + ( errorSplit[2] ? `:${errorSplit[2]}` : "" ) : error.toString();
        errorLog.innerText = errorMsg;
    }
    renderButton.disabled = false;
    rendering = false;
}

/* bundled examples: populate the dropdown, load on selection */
examples.forEach((example, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.innerText = example.name;
    exampleSelect.appendChild(option);
});

exampleSelect.addEventListener("change", () => {
    textArea.value = examples[exampleSelect.value].code;
    scoreSelect.value = "";//an example is not a saved score
});

textArea.value = examples[0].code;

playButton.addEventListener("click", startPlaying);

stopButton.addEventListener("click", stopPlaying);

renderButton.addEventListener("click", renderToFile);

let fontSize = 1.2;
zoomButtons.forEach((button,i) => {
    button.addEventListener("click", () => {
        if(i == 1){
            fontSize = fontSize > 0.8 ? fontSize - 0.1 : fontSize;
        }else{
            fontSize = fontSize < 1.5 ? fontSize + 0.1 : fontSize;
        }
        textArea.style.fontSize = fontSize + "em";
    });
});

//get samples (the engine repo root is one level up from ui/)
fetch("../samples/samples.json")
.then(res => res.json())
.then(async ({urls}) => { 
    /*
        urls : [ an array where each index represents a folder in the samples folder in the order in which we want it to be loaded, each folder will become a "bank"
            [ 
                "urls for every sample in each folder",
                "in the order in which we want them to be loaded",
                "/folder_name/sample_name.wav"
            ]
        ]
    */
    try{
        for(let i = 0; i < urls.length; i++){
            samples.push(
                await Promise.all(urls[i].map(url => {
                    return fetch("../samples" + url)
                    .then(res => res.arrayBuffer())
                    .then(data => context.decodeAudioData(data));
                }))
            );
        }
        errorLog.innerHTML = 'Welcome to éliane! just press play to execute the silly example on the left, or check the docs to make your own music. For more examples you can go <a href="https://github.com/jgms/construye-un-castillo" target="_blank">here</a>.';
    }catch(error){
        errorLog.classList.add("error");
        errorLog.innerText = "there was a problem loading the samples, check you samples.json file for any syntax/path errors.";
    }
});
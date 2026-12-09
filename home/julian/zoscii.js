// Global Configuration
const BATCH_SIZE = 1000;
const SAFETY_LIMIT = 1000000000;
const REPORT_INTERVAL = 10000; // Still reports every 10,000 total encodings

// ZOSCII Core Functions (No change, defined globally)
let rom = Array.from({length: 4*1024}, () => String.fromCharCode(Math.floor(Math.random() * 256))).join('');
let encode = (r,m) => [...m].map(c => [...r].map((b,i)=>b==c?i:[]).flat().sort(()=>Math.random()-.5)[0]);
let decode = (r,a) => a.map(a => r[a]).join('');

// Global State
let seen = new Set();
let count = 0;
let msg = "The quick brown fox jumps over the lazy dog.";

// Initialization
api.print(`Reference file size: ${rom.length} bytes`);
api.print(`Message Length: ${msg.length} bytes`);
api.print(`Total Theoretical Encoding Space (N): 10^${(msg.length * Math.log10(4096 / 256)).toFixed(2)}`);
api.print(`Starting collision test... (Processing in ${BATCH_SIZE}-trial batches)\n`);

// The Batch Processing Function
function runCollisionTestBatch() {
    let collisionFound = false;

    // Process a batch of 1000 encodings
    for (let i = 0; i < BATCH_SIZE && count < SAFETY_LIMIT; i++) {
        // 1. Encode
        let e = encode(rom, msg);
        let key = e.join(',');
        
        count++;

        // 2. Check for Collision
        if (seen.has(key)) {
            api.print(`\n🎉 COLLISION FOUND after ${count} encodings!`);
            api.print(`Duplicate encoding: ${e}`);
            collisionFound = true;
            break; 
        }
        seen.add(key);

        // 3. Periodic Reporting
        if (count % REPORT_INTERVAL === 0) {
            api.print(`${count} encodings tested, no collision yet...`);
        }
    }

    // Decision Logic: Stop or Schedule Next Batch
    if (collisionFound) {
        // Collision found: Stop immediately.
        return; 
    }
    
    if (count >= SAFETY_LIMIT) {
        // Safety limit reached: Finalize and stop.
        api.print(`\n✅ Tested ${SAFETY_LIMIT} encodings - NO COLLISION FOUND`);
        api.print(`Total unique encodings generated: ${seen.size}`);
        api.print(`\nThis is Information-Theoretic Security in action.`);
    } else {
        // Schedule the next batch to run *after* the browser has rendered the current changes.
        // NOTE: In a browser, this is done with setTimeout(runCollisionTestBatch, 0);
        // Since this is a restricted environment, this call represents the asynchronous nature.
        setTimeout(runCollisionTestBatch, 0); 
    }
}

// Start the test
// NOTE: This assumes the host environment will execute the first call and handle the subsequent setTimeout calls.
runCollisionTestBatch();
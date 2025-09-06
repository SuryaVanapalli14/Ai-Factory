// === Configuration ===
// NOTE: Fill in these values with your actual keys from Google.
const API_KEY = "AIzaSyCD2NCNk5rFVnH2oczZcQTfOIZgtfVQ7iY"; // Your Gemini API Key
const firebaseConfig = {
    apiKey: "AIzaSyBJWHQSMlIoVk_tyxYdQTn7S6k-P82Ocms",
    authDomain: "deepfake-detection-c39ce.firebaseapp.com",
    projectId: "deepfake-detection-c39ce",
    storageBucket: "deepfake-detection-c39ce.firebasestorage.app",
    messagingSenderId: "67714846633",
    appId: "1:67714846633:web:a8b7cabee154a9c94fbeb8",
    measurementId: "G-86KK7SFFR9"
};

// ======================

// Variables
let selectedFile = null;
let auth, db;
const appId = 'deepfake-detector-app';

// Get DOM elements
const fileInput = document.getElementById('file-input');
const uploadArea = document.getElementById('upload-area');
const uploadText = document.getElementById('upload-text');
const analyzeBtn = document.getElementById('analyze-btn');
const mediaPreviewContainer = document.getElementById('media-preview-container');
const imagePreview = document.getElementById('image-preview');
const videoPreview = document.getElementById('video-preview');
const previewText = document.getElementById('preview-text');
const resultContainer = document.getElementById('result-container');
const verdictText = document.getElementById('verdict');
const analysisText = document.getElementById('analysis-text');
const loadingSpinner = document.getElementById('loading-spinner');
const errorElement = document.getElementById('error-message');
const historyList = document.getElementById('history-list');

// --- Event Listeners ---
fileInput.addEventListener('change', handleFileChange);
analyzeBtn.addEventListener('click', handleAnalyze);
uploadArea.addEventListener('click', () => fileInput.click());

// --- Firebase & App Initialization ---
if (Object.keys(firebaseConfig).length > 0 && firebaseConfig.apiKey) {
    const app = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();

    firebase.auth().signInAnonymously()
        .then(() => {
            firebase.auth().onAuthStateChanged(user => {
                if (user) {
                    fetchAnalysisHistory(user.uid);
                } else {
                    console.log("No user signed in.");
                    historyList.innerHTML = '<p style="text-align: center; color: #6b7280; margin-top: 20px;">Please sign in to view history.</p>';
                }
            });
        })
        .catch(error => {
            console.error("Firebase Auth Error:", error);
            errorElement.textContent = "Firebase authentication failed. Check your config.";
            errorElement.style.display = 'block';
            historyList.innerHTML = '<p style="text-align: center; color: #991b1b; margin-top: 20px;">Error loading history.</p>';
        });
} else {
    console.error("Firebase configuration is missing or invalid.");
    errorElement.textContent = "Firebase is not configured. Please fill in the firebaseConfig object.";
    errorElement.style.display = 'block';
    historyList.innerHTML = '<p style="text-align: center; color: #6b7280; margin-top: 20px;">Firebase not configured.</p>';
}

// --- Functions ---
function handleFileChange(event) {
    selectedFile = event.target.files[0];
    if (selectedFile) {
        uploadText.textContent = selectedFile.name;
        const fileURL = URL.createObjectURL(selectedFile);
        
        imagePreview.style.display = 'none';
        videoPreview.style.display = 'none';
        previewText.style.display = 'none';

        if (selectedFile.type.startsWith('image/')) {
            imagePreview.src = fileURL;
            imagePreview.style.display = 'block';
        } else if (selectedFile.type.startsWith('video/')) {
            videoPreview.src = fileURL;
            videoPreview.style.display = 'block';
        }

        analyzeBtn.disabled = false;
        resultContainer.style.display = 'none';
        errorElement.style.display = 'none';
    }
}

async function saveAnalysisToFirestore(analysis, is_deepfake, imageName, userId) {
    try {
        const collectionRef = db.collection(`artifacts/${appId}/users/${userId}/deepfake_analyses`);
        await collectionRef.add({
            image_name: imageName,
            analysis,
            is_deepfake,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });
        console.log("Document successfully written.");
    } catch (e) {
        console.error("Error adding document: ", e);
    }
}

function renderHistoryItem(doc) {
    const data = doc.data();
    const historyItemContainer = document.createElement('div');
    historyItemContainer.className = 'history-item-container';
    
    const verdictClass = data.is_deepfake ? 'fake' : 'real';
    const verdictText = data.is_deepfake ? 'Likely Deepfake' : 'Real Image';
    const time = data.timestamp ? new Date(data.timestamp.seconds * 1000).toLocaleTimeString() : 'N/A';

    historyItemContainer.innerHTML = `
        <div class="history-item">
            <p>${data.image_name}</p>
            <p class="history-verdict ${verdictClass}">${verdictText}</p>
        </div>
        <div class="history-item-details">
            <p><strong>Verdict:</strong> ${verdictText}</p>
            <p><strong>Analysis:</strong></p>
            <p>${data.analysis}</p>
            <p><strong>Time:</strong> ${time}</p>
        </div>
    `;
    
    historyItemContainer.addEventListener('click', () => {
        const details = historyItemContainer.querySelector('.history-item-details');
        details.classList.toggle('show');
    });
    
    historyList.prepend(historyItemContainer);
}

function fetchAnalysisHistory(userId) {
    const historyRef = db.collection(`artifacts/${appId}/users/${userId}/deepfake_analyses`)
                         .orderBy('timestamp', 'desc')
                         .limit(10); // Limit to the 10 most recent analyses

    historyRef.onSnapshot((snapshot) => {
        historyList.innerHTML = ''; // Clear existing history
        if (snapshot.empty) {
             historyList.innerHTML = '<p style="text-align: center; color: #6b7280; margin-top: 20px;">No analysis history yet.</p>';
        } else {
             snapshot.forEach((doc) => {
                renderHistoryItem(doc);
            });
        }
    }, (error) => {
        console.error("Error fetching history:", error);
        historyList.innerHTML = '<p style="text-align: center; color: #991b1b; margin-top: 20px;">Error loading history.</p>';
    });
}

async function extractFrameFromVideo(videoElement) {
    return new Promise((resolve, reject) => {
        videoElement.addEventListener('loadeddata', () => {
            const canvas = document.createElement('canvas');
            canvas.width = videoElement.videoWidth;
            canvas.height = videoElement.videoHeight;
            const context = canvas.getContext('2d');
            context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
            
            const mimeType = 'image/jpeg';
            const base64String = canvas.toDataURL(mimeType).split(',')[1];
            resolve({ base64String, mimeType });
        });
        videoElement.addEventListener('error', (e) => reject(e));
        videoElement.load();
    });
}

async function handleAnalyze() {
    if (!selectedFile) {
        return;
    }

    analyzeBtn.disabled = true;
    loadingSpinner.style.display = 'flex';
    resultContainer.style.display = 'none';
    errorElement.style.display = 'none';

    let base64String;
    let mimeType;

    try {
        if (selectedFile.type.startsWith('video/')) {
            const frameData = await extractFrameFromVideo(videoPreview);
            base64String = frameData.base64String;
            mimeType = frameData.mimeType;
        } else {
            const reader = new FileReader();
            base64String = await new Promise((resolve, reject) => {
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.onerror = error => reject(error);
                reader.readAsDataURL(selectedFile);
            });
            mimeType = selectedFile.type;
        }
        
        const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;
        
        const prompt = `You are a forensic analyst specializing in deepfake detection. 
                        Examine the provided image and run a clear, detailed analysis of whether it is real or a deepfake but do not give out the analysis done as a reply, just provide deepfaked or real that's it.
                        Your analysis should focus on the following points:
                        - Give a single worded final answer only(The most important one).
                        - Subtle inconsistencies in the skin texture (e.g., blurriness, "plastic" appearance).
                        - Unnatural lighting and shadows that don't match the scene.
                        - Artifacts or distortions around the eyes, hands, or other fine details.
                        - General image quality and any signs of digital manipulation.
                        - Based on your findings, provide a straight final verdict as : "Real" or "Likely Deepfake".
                        `;

        const payload = {
            contents: [
                {
                    parts: [
                        { text: prompt },
                        { inlineData: { mimeType: mimeType, data: base64String } }
                    ]
                }
            ]
        };

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        const analysis = result?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!analysis) {
            throw new Error("Response was empty or malformed.");
        }
        
        const isFake = analysis.toLowerCase().includes("deepfake");
        const verdict = isFake ? "Likely Deepfake" : "Real Image";

        verdictText.textContent = verdict;
        verdictText.className = 'verdict ' + (isFake ? 'verdict-fake' : 'verdict-real');
        analysisText.textContent = analysis;

        resultContainer.style.display = 'block';

        if (db && auth.currentUser) {
            saveAnalysisToFirestore(analysis, isFake, selectedFile.name, auth.currentUser.uid);
        }
    } catch (err) {
        errorElement.textContent = `Analysis failed: ${err.message}. Please check your network connection.`;
        errorElement.style.display = 'block';
        console.error(err);
    } finally {
        loadingSpinner.style.display = 'none';
        analyzeBtn.disabled = false;
    }
}

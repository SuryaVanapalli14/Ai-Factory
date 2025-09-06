Deepfake Detector
This is a web application that uses the Gemini API to detect whether an image or video is a deepfake. The project is designed to be simple and easy to run, with all the necessary code provided in separate files for a clear project structure.

Project Structure
index.html: The main file containing the application's HTML and CSS.

script.js: Contains all the JavaScript logic for handling file uploads, API calls, and displaying the analysis history from a Firestore database.

README.md: This file provides instructions for setting up and running the project.

Prerequisites
To run this project, you need to have a few things set up.

Firebase Project: A Firebase project to store the analysis history. You can create one for free at the Firebase Console.

Gemini API Key: An API key to access the Gemini API for image and video analysis. You can get one for free at Google AI Studio.

Setup and Configuration
Create a Project Folder: Create a new folder on your computer and place the index.html and script.js files inside it.

Add Your API Keys:

Open script.js in a code editor.

Paste your Gemini API key into the API_KEY constant.

Paste your Firebase project configuration into the firebaseConfig object.

How to Run the Application
Open the index.html file in any modern web browser (like Chrome, Firefox, or Edge). You can do this by double-clicking the file.

The application will load, and you can start using it to analyze images and videos. The analysis history will be saved to your Firebase project.

Key Features
Image and Video Support: Analyze both static images and video clips.

Gemini API: Uses Google's powerful foundation models for highly accurate deepfake detection.

Persistent History: Saves all analysis results to a Firestore database and displays them in real-time.
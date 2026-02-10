const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
require('dotenv').config();


const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Firebase Admin
// Ideally, use environment variables or a service account file
// const serviceAccount = require('./serviceAccountKey.json');
// admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount)
// });

// Simplified initialization for now (or placeholder) - User needs to provide credentials
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp();
} else {
    try {
        const serviceAccount = require('./serviceAccountKey.json');
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } catch (error) {
        console.warn("Warning: serviceAccountKey.json not found. Firebase Admin not initialized correctly.");
    }
}

app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Root route for verification
app.get('/', (req, res) => {
    res.send('Backend is running!');
});

// Middleware to verify Firebase ID Token
async function verifyToken(req, res, next) {
    const idToken = req.headers.authorization?.split('Bearer ')[1];

    if (!idToken) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        req.user = decodedToken;
        next();
    } catch (error) {
        console.error('Error verifying token:', error);
        return res.status(403).json({ error: 'Unauthorized: Invalid token' });
    }
}

// Routes
// GET all tasks for the authenticated user
app.get('/tasks', verifyToken, async (req, res) => {
    try {
        const tasksSnapshot = await admin.firestore()
            .collection('users')
            .doc(req.user.uid)
            .collection('tasks')
            .orderBy('createdAt', 'desc')
            .get();

        const tasks = tasksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST a new task
app.post('/tasks', verifyToken, async (req, res) => {
    try {
        const { title, description } = req.body;
        if (!title) return res.status(400).json({ error: 'Title is required' });

        const newTask = {
            title,
            description: description || '',
            status: 'Pending',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await admin.firestore()
            .collection('users')
            .doc(req.user.uid)
            .collection('tasks')
            .add(newTask);

        res.status(201).json({ id: docRef.id, ...newTask });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT update a task
app.put('/tasks/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        await admin.firestore()
            .collection('users')
            .doc(req.user.uid)
            .collection('tasks')
            .doc(id)
            .update(updates);

        res.json({ message: 'Task updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE a task
app.delete('/tasks/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        await admin.firestore()
            .collection('users')
            .doc(req.user.uid)
            .collection('tasks')
            .doc(id)
            .delete();

        res.json({ message: 'Task deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Multler Setup for File Uploads
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

// POST Upload Profile Picture
app.post('/upload-profile', verifyToken, upload.single('profilePic'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Get a reference to the storage bucket
        // Note: You must ensure your service account has "Storage Admin" or "Storage Object Admin" role
        const bucket = admin.storage().bucket(process.env.FIREBASE_STORAGE_BUCKET);

        const fileName = `profile-pics/${req.user.uid}_${Date.now()}_${req.file.originalname}`;
        const fileUpload = bucket.file(fileName);

        const blobStream = fileUpload.createWriteStream({
            metadata: {
                contentType: req.file.mimetype
            }
        });

        blobStream.on('error', (error) => {
            console.error('Blob stream error:', error);
            res.status(500).json({ error: 'Upload failed' });
        });

        blobStream.on('finish', async () => {
            // Make the file public (or generate signed URL)
            // Note: making it public requires Storage rules to allow it, or using the ACL API if enabled
            // For simplicity, we'll try making it public.
            try {
                await fileUpload.makePublic();
                const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

                // Update User Profile with new Photo URL
                await admin.auth().updateUser(req.user.uid, {
                    photoURL: publicUrl
                });

                res.json({ message: 'Upload successful', photoURL: publicUrl });
            } catch (err) {
                console.error('Error making file public or updating profile:', err);
                // Fallback: Generate signed URL if public fails? 
                // For this assignment, we'll return error but hopefully it works.
                res.status(500).json({ error: 'Upload completed but failed to update profile: ' + err.message });
            }
        });

        blobStream.end(req.file.buffer);

    } catch (error) {
        console.error('Server upload error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

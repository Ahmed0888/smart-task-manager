import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../hooks/useAuth";

export default function TaskForm() {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { currentUser } = useAuth();

    async function handleSubmit(e) {
        e.preventDefault();
        if (!title.trim()) return;

        try {
            setError("");
            setLoading(true);
            await addDoc(collection(db, "users", currentUser.uid, "tasks"), {
                title: title.trim(),
                description: description.trim(),
                status: "Pending", // Default status
                createdAt: serverTimestamp(),
            });
            setTitle("");
            setDescription("");
        } catch (err) {
            console.error("Task submission error:", err);
            // Check for specific Firestore permission errors
            if (err.code === 'permission-denied') {
                setError("Permission denied. Check your Firestore rules.");
            } else {
                setError("Failed to add task: " + err.message);
            }
            alert("Error adding task: " + err.message);
        }
        setLoading(false);
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Title</label>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What needs to be done?"
                    className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 text-white placeholder-gray-500"
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Details (optional)"
                    rows="3"
                    className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 text-white placeholder-gray-500"
                />
            </div>
            <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
            >
                {loading ? "Adding..." : "Add Task"}
            </button>
        </form>
    );
}

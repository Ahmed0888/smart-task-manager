import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import TaskForm from "./TaskForm";
import TaskList from "./TaskList";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
    const { currentUser, logout } = useAuth();
    const [error, setError] = useState("");
    const navigate = useNavigate();

    async function handleLogout() {
        setError("");
        try {
            await logout();
            navigate("/login");
        } catch {
            setError("Failed to log out");
        }
    }

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100">
            {/* Navbar */}
            <nav className="bg-gray-800 border-b border-gray-700 shadow-lg">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white">
                                TM
                            </div>
                            <span className="font-bold text-xl tracking-tight">Smart Task Manager</span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="text-sm text-gray-400 hidden sm:block">
                                {currentUser?.email}
                            </div>
                            <button
                                onClick={handleLogout}
                                className="bg-gray-700 hover:bg-gray-600 text-sm px-4 py-2 rounded-lg transition-colors border border-gray-600"
                            >
                                Log Out
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {error && (
                    <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded mb-6">
                        {error}
                    </div>
                )}

                {/* Profile Section */}
                <div className="mb-8 p-6 bg-gray-800 rounded-xl border border-gray-700 shadow-lg flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-indigo-500 bg-gray-700">
                            {currentUser?.photoURL ? (
                                <img src={currentUser.photoURL} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-400">
                                    {currentUser?.email?.charAt(0).toUpperCase()}
                                </div>
                            )}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Welcome, {currentUser?.email?.split('@')[0]}</h2>
                            <p className="text-sm text-gray-400">Manage your tasks effectively</p>
                        </div>
                    </div>

                    <FileUpload />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                    {/* Sidebar / Task Form */}
                    <div className="md:col-span-4 lg:col-span-3 space-y-6">
                        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg">
                            <h2 className="text-lg font-semibold mb-4 text-indigo-400">Create New Task</h2>
                            <TaskForm />
                        </div>
                    </div>

                    {/* Task List */}
                    <div className="md:col-span-8 lg:col-span-9">
                        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg min-h-[500px]">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold">My Tasks</h2>
                            </div>
                            <TaskList />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function FileUpload() {
    const [uploading, setUploading] = useState(false);
    const { currentUser } = useAuth();

    async function handleFileChange(e) {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('profilePic', file);

        try {
            const token = await currentUser.getIdToken();
            // Use window.location.hostname to assume backend is on same host, port 5000
            // Or fallback to localhost if developing locally
            const backendUrl = `http://localhost:5000/upload-profile`;

            console.log("Uploading to:", backendUrl);

            const response = await fetch(backendUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(data.error || 'Upload failed with status ' + response.status);
            }

            alert('Profile picture updated! Please refresh the page to see changes.');
            window.location.reload();

        } catch (error) {
            console.error("Upload error:", error);
            alert('Failed to upload: ' + error.message);
        } finally {
            setUploading(false);
        }
    }

    return (
        <div>
            <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors shadow-lg shadow-indigo-500/30 flex items-center gap-2">
                {uploading ? "Uploading..." : "Change Photo"}
                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={uploading} />
            </label>
        </div>
    );
}

import { useEffect, useState } from "react";
import {
    collection,
    onSnapshot,
    query,
    orderBy,
    deleteDoc,
    doc,
    updateDoc
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../hooks/useAuth";

export default function TaskList() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const { currentUser } = useAuth();

    useEffect(() => {
        if (!currentUser) return;

        const q = query(
            collection(db, "users", currentUser.uid, "tasks"),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const taskData = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            }));
            setTasks(taskData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching tasks:", error);
            setLoading(false);
            alert("Error loading tasks: " + error.message);
        });

        return unsubscribe;
    }, [currentUser]);

    async function handleDelete(id) {
        if (window.confirm("Are you sure you want to delete this task?")) {
            await deleteDoc(doc(db, "users", currentUser.uid, "tasks", id));
        }
    }

    async function handleToggleStatus(task) {
        await updateDoc(doc(db, "users", currentUser.uid, "tasks", task.id), {
            status: task.status === "Pending" ? "Completed" : "Pending",
        });
    }

    if (loading) {
        return <div className="text-center text-gray-400 py-8">Loading tasks...</div>;
    }

    if (tasks.length === 0) {
        return (
            <div className="text-center text-gray-500 py-12">
                <p className="text-lg">No tasks yet.</p>
                <p className="text-sm">Create one to get started!</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {tasks.map((task) => (
                <div
                    key={task.id}
                    className={`p-4 rounded-lg border flex items-center justify-between group transition-all duration-200 ${task.status === "Completed"
                        ? "bg-gray-800/50 border-gray-700 opacity-75"
                        : "bg-gray-700/50 border-gray-600 hover:border-indigo-500/50"
                        }`}
                >
                    <div className="flex-1 min-w-0 pr-4">
                        <h3 className={`font-semibold truncate ${task.status === "Completed" ? "text-gray-500 line-through" : "text-white"
                            }`}>
                            {task.title}
                        </h3>
                        {task.description && (
                            <p className={`text-sm truncate ${task.status === "Completed" ? "text-gray-600" : "text-gray-400"
                                }`}>
                                {task.description}
                            </p>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${task.status === "Pending"
                                ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                                : "bg-green-500/20 text-green-400 border border-green-500/30"
                                }`}>
                                {task.status}
                            </span>
                            <span className="text-xs text-gray-500">
                                {task.createdAt?.seconds
                                    ? new Date(task.createdAt.seconds * 1000).toLocaleDateString()
                                    : "Just now"}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            onClick={() => handleToggleStatus(task)}
                            className={`p-2 rounded-lg transition-colors ${task.status === "Pending"
                                ? "bg-green-600/20 text-green-400 hover:bg-green-600/40"
                                : "bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/40"
                                }`}
                            title={task.status === "Pending" ? "Mark as Completed" : "Mark as Pending"}
                        >
                            {task.status === "Pending" ? "✓" : "↩"}
                        </button>
                        <button
                            onClick={() => handleDelete(task.id)}
                            className="p-2 bg-red-600/20 text-red-400 hover:bg-red-600/40 rounded-lg transition-colors"
                            title="Delete Task"
                        >
                            🗑
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}

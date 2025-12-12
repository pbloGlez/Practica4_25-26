import { ObjectId } from "mongodb";
import { getDB } from "../db/mongo";
import { COLLECTION_TASKS, COLLECTION_PROJECTS } from "../utils";

export const createTask = async (title: string, projectId: string, assignedTo: string | null, priority: string, dueDate: string | null, userId: string) => {
    const db = getDB();
    
    // Verificar que el usuario tiene acceso al proyecto (es owner o member)
    const project = await db.collection(COLLECTION_PROJECTS).findOne({
        _id: new ObjectId(projectId),
        $or: [
            { owner: new ObjectId(userId) },
            { members: new ObjectId(userId) }
        ]
    });
    if(!project) throw new Error("Proyecto no encontrado o no autorizado");
    
    // Si se asigna a un usuario, verificar que existe
    if(assignedTo) {
        const assignedUser = await db.collection("users").findOne({
            _id: new ObjectId(assignedTo)
        });
        if(!assignedUser) throw new Error("Usuario asignado no encontrado");
    }
    
    const result = await db.collection(COLLECTION_TASKS).insertOne({
        title,
        projectId: new ObjectId(projectId),
        assignedTo: assignedTo ? new ObjectId(assignedTo) : null,
        status: 'PENDING',
        priority,
        dueDate: dueDate || null,
        createdAt: new Date().toISOString()
    });
    
    return await getTaskById(result.insertedId.toString());
};

export const getTaskById = async (id: string) => {
    const db = getDB();
    const task = await db.collection(COLLECTION_TASKS).findOne({_id: new ObjectId(id)});
    if(!task) return null;
    
    return {
        ...task,
        _id: task._id.toString(),
        projectId: task.projectId.toString(),
        assignedTo: task.assignedTo ? task.assignedTo.toString() : null
    };
};

export const updateTaskStatus = async (taskId: string, status: string, userId: string) => {
    const db = getDB();
    
    // Verificar que la tarea existe
    const task = await getTaskById(taskId);
    if(!task) throw new Error("Tarea no encontrada");
    
    // Verificar que el usuario tiene acceso al proyecto
    const project = await db.collection(COLLECTION_PROJECTS).findOne({
        _id: new ObjectId(task.projectId),
        $or: [
            { owner: new ObjectId(userId) },
            { members: new ObjectId(userId) }
        ]
    });
    if(!project) throw new Error("No autorizado para modificar esta tarea");
    
    await db.collection(COLLECTION_TASKS).updateOne(
        { _id: new ObjectId(taskId) },
        { $set: { status } }
    );
    
    return await getTaskById(taskId);
};

export const getTasksByProject = async (projectId: string) => {
    const db = getDB();
    const tasks = await db.collection(COLLECTION_TASKS)
        .find({ projectId: new ObjectId(projectId) })
        .toArray();
    
    return tasks.map(task => ({
        ...task,
        _id: task._id.toString(),
        projectId: task.projectId.toString(),
        assignedTo: task.assignedTo ? task.assignedTo.toString() : null
    }));
};
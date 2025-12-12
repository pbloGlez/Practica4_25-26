import { ObjectId } from "mongodb";
import { getDB } from "../db/mongo";
import { COLLECTION_PROJECTS, COLLECTION_TASKS } from "../utils";

export const createProject = async (name: string, description: string, startDate: string, endDate: string, ownerId: string) => {
    const db = getDB();
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    if(end <= start) throw new Error("endDate debe ser posterior a startDate");
    
    const result = await db.collection(COLLECTION_PROJECTS).insertOne({
        name,
        description,
        startDate,
        endDate,
        owner: new ObjectId(ownerId),
        members: [],
        createdAt: new Date().toISOString()
    });
    
    return await getProjectById(result.insertedId.toString());
};

export const getProjectById = async (id: string) => {
    const db = getDB();
    const project = await db.collection(COLLECTION_PROJECTS).findOne({_id: new ObjectId(id)});
    if(!project) return null;
    
    return {
        ...project,
        _id: project._id.toString(),
        owner: project.owner.toString(),
        members: project.members.map((m: ObjectId) => m.toString())
    };
};

export const getUserProjects = async (userId: string) => {
    const db = getDB();
    const projects = await db.collection(COLLECTION_PROJECTS).find({
        $or: [
            { owner: new ObjectId(userId) },
            { members: new ObjectId(userId) }
        ]
    }).toArray();
    
    return projects.map(project => ({
        ...project,
        _id: project._id.toString(),
        owner: project.owner.toString(),
        members: project.members.map((m: ObjectId) => m.toString())
    }));
};

export const addMemberToProject = async (projectId: string, userId: string, ownerId: string) => {
    const db = getDB();
    
    // Verificar que el usuario es el owner
    const project = await db.collection(COLLECTION_PROJECTS).findOne({
        _id: new ObjectId(projectId),
        owner: new ObjectId(ownerId)
    });
    if(!project) throw new Error("Proyecto no encontrado o no autorizado");
    
    // Verificar que el usuario no es ya miembro
    const isMember = project.members.some((m: ObjectId) => m.toString() === userId);
    if(isMember) throw new Error("El usuario ya es miembro del proyecto");
    
    await db.collection(COLLECTION_PROJECTS).updateOne(
        { _id: new ObjectId(projectId) },
        { $addToSet: { members: new ObjectId(userId) } }
    );
    
    return await getProjectById(projectId);
};

export const deleteProject = async (projectId: string, userId: string) => {
    const db = getDB();
    
    // Verificar que el usuario es el owner
    const project = await db.collection(COLLECTION_PROJECTS).findOne({
        _id: new ObjectId(projectId),
        owner: new ObjectId(userId)
    });
    if(!project) throw new Error("Proyecto no encontrado o no autorizado");
    
    await Promise.all([
        db.collection(COLLECTION_PROJECTS).deleteOne({ _id: new ObjectId(projectId) }),
        db.collection(COLLECTION_TASKS).deleteMany({ projectId: new ObjectId(projectId) })
    ]);
    
    return true;
};
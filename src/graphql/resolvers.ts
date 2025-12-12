import { IResolvers } from "@graphql-tools/utils";
import { createUser, validateUser, getAllUsers } from "../collections/users";
import { createProject, getUserProjects, getProjectById,addMemberToProject,deleteProject } from "../collections/projects";
import {createTask, updateTaskStatus,getTasksByProject } from "../collections/tasks";
import { signToken } from "../auth";
import { getDB } from "../db/mongo";
import { ObjectId } from "mongodb";
import { COLLECTION_USERS } from "../utils";

export const resolvers: IResolvers = {
    Query: {
        myProjects: async (_, __, { user }) => {
            if(!user) throw new Error("No autenticado");
            return await getUserProjects(user._id.toString());
        },
        
        projectDetails: async (_, { projectId }, { user }) => {
            if(!user) throw new Error("No autenticado");
            
            // Verificar acceso primero
            const userProjects = await getUserProjects(user._id.toString());
            const hasAccess = userProjects.some(p => p._id === projectId);
            if(!hasAccess) throw new Error("No autorizado");
            
            return await getProjectById(projectId);
        },
        
        users: async () => {
            return await getAllUsers();
        }
    },
    
    Mutation: {
        register: async (_, { input }) => {
            const userId = await createUser(input.username, input.email, input.password);
            const token = signToken(userId);
            return { 
                token, 
                user: { 
                    _id: userId, 
                    username: input.username, 
                    email: input.email,
                    createdAt: new Date().toISOString()
                } 
            };

        },
        
        login: async (_, { input }) => {
            const user = await validateUser(input.email, input.password);
            if(!user) throw new Error("Credenciales inválidas");
            
            const token = signToken(user._id.toString());
            return {
                token,
                user: {
                    _id: user._id.toString(),
                    username: user.username,
                    email: user.email,
                    createdAt: user.createdAt
                }
            };

        },
        
        createProject: async (_, { input }, { user }) => {
            if(!user) throw new Error("No autenticado");
            return await createProject(
                input.name, 
                input.description || "", 
                input.startDate, 
                input.endDate, 
                user._id.toString()
            );
        },
        
        addMember: async (_, { projectId, userId }, { user }) => {
            if(!user) throw new Error("No autenticado");
            return await addMemberToProject(projectId, userId, user._id.toString());
        },
        
        createTask: async (_, { projectId, input }, { user }) => {
            if(!user) throw new Error("No autenticado");
            return await createTask(
                input.title,
                projectId,
                input.assignedTo || null,
                input.priority,
                input.dueDate || null,
                user._id.toString()
            );
        },
        
        updateTaskStatus: async (_, { taskId, status }, { user }) => {
            if(!user) throw new Error("No autenticado");
            return await updateTaskStatus(taskId, status, user._id.toString());
        },
        
        deleteProject: async (_, { id }, { user }) => {
            if(!user) throw new Error("No autenticado");
            const result = await deleteProject(id, user._id.toString());
            return result;
        }
    },
    
    // Field resolvers
    Project: {
        tasks: async (parent) => {
            return await getTasksByProject(parent._id);
        },
        
        owner: async (parent) => { 
            const db = getDB(); 
            const owner = await db.collection(COLLECTION_USERS).findOne({
                _id: new ObjectId(parent.owner)
            });
            if(!owner) return null;
            return {
                _id: owner._id.toString(),
                username: owner.username,
                email: owner.email,
                createdAt: owner.createdAt
            };
        },
        
        members: async (parent) => { 
            const db = getDB(); 
            if(!parent.members || parent.members.length === 0) return [];
            
            const members = await db.collection(COLLECTION_USERS)
                .find({ _id: { $in: parent.members.map((id: string) => new ObjectId(id)) } })
                .toArray();
            
            return members.map(user => ({
                _id: user._id.toString(),
                username: user.username,
                email: user.email,
                createdAt: user.createdAt
            }));
        }
    },
    
    Task: {
        project: async (parent) => {
            return await getProjectById(parent.projectId);
        },
        
        assignedTo: async (parent) => {
            if(!parent.assignedTo) return null;
            const db = getDB();
            const user = await db.collection(COLLECTION_USERS).findOne({
                _id: new ObjectId(parent.assignedTo)
            });
            if(!user) return null;
            return {
                _id: user._id.toString(),
                username: user.username,
                email: user.email,
                createdAt: user.createdAt
            };
        }
    }
};
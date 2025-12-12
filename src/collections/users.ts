import { getDB } from "../db/mongo";
import bcrypt from "bcryptjs";
import { COLLECTION_USERS } from "../utils";
import { ObjectId } from "mongodb";

export const createUser = async (username: string, email: string, password: string) => {
    const db = getDB();
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.collection(COLLECTION_USERS).insertOne({
        username,
        email,
        password: hashedPassword,
        createdAt: new Date().toISOString()
    });

    return result.insertedId.toString();
};

export const validateUser = async (email: string, password: string) => {
    const db = getDB();
    const user = await db.collection(COLLECTION_USERS).findOne({email});
    if(!user) return null;

    const validPassword = await bcrypt.compare(password, user.password);
    if(!validPassword) return null;

    return {
        _id: user._id,        
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
        password: user.password 
    };
};

export const findUserById = async (id: string) => {
    const db = getDB();
    const user = await db.collection(COLLECTION_USERS).findOne({_id: new ObjectId(id)});
    if(!user) return null;
    
    return {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
    };
};

export const getAllUsers = async () => {
    const db = getDB();
    const users = await db.collection(COLLECTION_USERS).find({}).toArray();
    
    return users.map(user => ({
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
    }));
};
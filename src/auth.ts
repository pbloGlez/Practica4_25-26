import dotenv from 'dotenv';
import jwt from "jsonwebtoken";
import { getDB } from './db/mongo';
import { ObjectId } from 'mongodb';
import { COLLECTION_USERS } from './utils';

dotenv.config();

const SUPER_SECRETO = "eraseUnaVezEnNarnia12345"; 

type TokenPayload = {
    userId: string;
}

export const signToken = (userId: string) => {
    return jwt.sign({ userId }, SUPER_SECRETO!, { expiresIn: "1h" });
};

export const verifyToken = (token: string): TokenPayload | null => {
    try {
        if(!SUPER_SECRETO) throw new Error("SECRET no está definido");
        return jwt.verify(token, SUPER_SECRETO) as TokenPayload;
    } catch (err) {
        return null;
    }
};

export const getUserFromToken = async (token: string) => {
    const payload = verifyToken(token);
    if(!payload) return null;
    const db = getDB();
    return await db.collection(COLLECTION_USERS).findOne({
        _id: new ObjectId(payload.userId)
    });
};
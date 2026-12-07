import mysql from "mysql2/promise";
import { getDatabaseConfig } from "./db.js";

export const database = mysql.createPool(getDatabaseConfig());

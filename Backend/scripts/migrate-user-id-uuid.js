import "dotenv/config";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const database = mysql.createPool(getDatabaseConfig());
const uuidColumnDefinition =
  "CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL";

try {
  const [userIdColumns] = await database.query("SHOW COLUMNS FROM users");
  let userIdColumn = userIdColumns.find(({ Field }) => Field === "user_id");
  const temporaryColumn = userIdColumns.find(
    ({ Field }) => Field === "user_id_uuid",
  );

  if (!userIdColumn && temporaryColumn) {
    await database.query(
      `ALTER TABLE users CHANGE COLUMN user_id_uuid user_id ${uuidColumnDefinition}`,
    );
    console.log("Finished the users.user_id UUID migration.");
  } else if (userIdColumn?.Type.toLowerCase() === "char(36)") {
    console.log("users.user_id is already a UUID.");
  } else if (!userIdColumn || !/^(?:int|bigint)\(/i.test(userIdColumn.Type)) {
    throw new Error("users.user_id has an unsupported schema; no migration was applied.");
  } else {
    const [referencingKeys] = await database.execute(
      "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'users' AND REFERENCED_COLUMN_NAME = 'user_id'",
    );
    const [userIdColumnsInSchema] = await database.execute(
      "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'user_id' AND TABLE_NAME <> 'users'",
    );

    if (referencingKeys.length || userIdColumnsInSchema.length) {
      const relatedColumns = userIdColumnsInSchema
        .map(({ TABLE_NAME, COLUMN_NAME }) => `${TABLE_NAME}.${COLUMN_NAME}`)
        .join(", ");
      throw new Error(
        `Cannot migrate user_id while related columns exist${relatedColumns ? `: ${relatedColumns}` : ""}.`,
      );
    }

    if (!temporaryColumn) {
      await database.query(
        "ALTER TABLE users ADD COLUMN user_id_uuid CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL",
      );
    }

    const [rowsWithoutUuid] = await database.query(
      "SELECT user_id FROM users WHERE user_id_uuid IS NULL",
    );
    for (const { user_id: oldUserId } of rowsWithoutUuid) {
      await database.execute(
        "UPDATE users SET user_id_uuid = ? WHERE user_id = ?",
        [randomUUID(), oldUserId],
      );
    }

    await database.query(
      `ALTER TABLE users MODIFY COLUMN user_id_uuid ${uuidColumnDefinition}`,
    );

    const [indexes] = await database.query("SHOW INDEX FROM users");
    if (indexes.some(({ Key_name }) => Key_name === "PRIMARY")) {
      await database.query(
        "ALTER TABLE users MODIFY COLUMN user_id INT UNSIGNED NOT NULL, DROP PRIMARY KEY",
      );
    } else {
      await database.query(
        "ALTER TABLE users MODIFY COLUMN user_id INT UNSIGNED NOT NULL",
      );
    }

    await database.query("ALTER TABLE users DROP COLUMN user_id");
    await database.query(
      `ALTER TABLE users CHANGE COLUMN user_id_uuid user_id ${uuidColumnDefinition}, ADD PRIMARY KEY (user_id)`,
    );

    console.log(`Migrated ${rowsWithoutUuid.length} existing users to UUID IDs.`);
  }

  const [columns] = await database.query("SHOW COLUMNS FROM users");
  const finalUserIdColumn = columns.find(({ Field }) => Field === "user_id");
  if (finalUserIdColumn?.Type.toLowerCase() !== "char(36)") {
    throw new Error("users.user_id UUID migration verification failed.");
  }
  if (columns[0]?.Field !== "user_id") {
    await database.query(
      `ALTER TABLE users MODIFY COLUMN user_id ${uuidColumnDefinition} FIRST`,
    );
  }
  let [indexes] = await database.query("SHOW INDEX FROM users");
  if (!indexes.some(({ Key_name }) => Key_name === "PRIMARY")) {
    await database.query("ALTER TABLE users ADD PRIMARY KEY (user_id)");
  }

  let [finalColumns] = await database.query("SHOW COLUMNS FROM users");
  let numericIdColumn = finalColumns.find(({ Field }) => Field === "id");
  if (!numericIdColumn) {
    await database.query(
      "ALTER TABLE users ADD COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT FIRST, ADD UNIQUE KEY uq_users_auto_increment (id)",
    );
  } else if (
    !numericIdColumn.Type.toLowerCase().startsWith("int(") ||
    !numericIdColumn.Type.toLowerCase().includes("unsigned") ||
    numericIdColumn.Extra !== "auto_increment"
  ) {
    throw new Error("users.id exists but is not an auto-incrementing unsigned integer.");
  }

  [indexes] = await database.query("SHOW INDEX FROM users");
  if (!indexes.some(({ Key_name }) => Key_name === "uq_users_auto_increment")) {
    await database.query(
      "ALTER TABLE users ADD UNIQUE KEY uq_users_auto_increment (id)",
    );
  }

  [finalColumns] = await database.query("SHOW COLUMNS FROM users");
  if (finalColumns[0]?.Field !== "id") {
    await database.query(
      "ALTER TABLE users MODIFY COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT FIRST",
    );
  }
} finally {
  await database.end();
}

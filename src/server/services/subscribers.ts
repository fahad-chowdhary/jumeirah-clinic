import "server-only";
import { connectDb } from "../db";
import { Subscriber } from "../models/Subscriber";

/** Saves a newsletter signup. Signing up twice is harmless: the upsert leaves one record. */
export async function subscribe(email: string): Promise<void> {
  await connectDb();
  await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
}

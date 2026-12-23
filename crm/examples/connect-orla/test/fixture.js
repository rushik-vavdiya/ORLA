// Orla-shaped sample data (same collection and field names as Orla's Mongoose models), for tests and demos.
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";

export async function startOrlaFixture() {
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri("orla");
  const client = await MongoClient.connect(uri);
  const db = client.db("orla");
  const at = (d) => new Date(Date.now() - d * 86400000);
  const ids = Object.fromEntries(["ann", "bob", "cy", "admin", "blocked", "noemail"].map((k) => [k, new ObjectId()]));
  await db.collection("users").insertMany([
    { _id: ids.ann, name: "Ann Lee", email: "ann@example.test", phone: "+919800000001", role: "customer", status: "active", isEmailVerified: true, password: "$2a$hash", passwordResetOtp: "123456", createdAt: at(90), updatedAt: at(10) },
    { _id: ids.bob, name: "Bob Ray", email: "bob@example.test", role: "customer", status: "active", isEmailVerified: false, password: "$2a$hash", createdAt: at(40), updatedAt: at(40) },
    { _id: ids.cy, name: "Cy Zed", email: "cy@example.test", role: "customer", status: "active", isEmailVerified: true, googleId: "g-1", createdAt: at(5), updatedAt: at(5) },
    { _id: ids.admin, name: "Shop Admin", email: "admin@example.test", role: "admin", status: "active", isEmailVerified: true, createdAt: at(200), updatedAt: at(200) },
    { _id: ids.blocked, name: "Blocked Bo", email: "blocked@example.test", role: "customer", status: "blocked", createdAt: at(60), updatedAt: at(60) },
    { _id: ids.noemail, name: "No Email", role: "customer", status: "active", createdAt: at(60), updatedAt: at(60) },
  ]);
  const item = (sku, name, price, qty, sellerStatus = "pending") => ({ product: new ObjectId(), seller: new ObjectId(), sku, productName: name, name: "", pricePaise: price, quantity: qty, lineTotalPaise: price * qty, sellerStatus });
  await db.collection("orders").insertMany([
    { orderNumber: "MH-1", user: ids.ann, items: [item("SH-1", "Linen Shirt", 320000, 1, "delivered")], subtotalPaise: 320000, shippingFeePaise: 5000, totalPaise: 325000, orderStatus: "delivered", paymentStatus: "paid", createdAt: at(30), updatedAt: at(25) },
    { orderNumber: "MH-2", user: ids.ann, items: [item("SC-1", "Silk Scarf", 240000, 2)], subtotalPaise: 480000, shippingFeePaise: 0, totalPaise: 480000, orderStatus: "confirmed", paymentStatus: "paid", createdAt: at(3), updatedAt: at(3) },
    { orderNumber: "MH-3", user: ids.bob, items: [item("BG-1", "Canvas Tote", 180000, 1, "cancelled")], subtotalPaise: 180000, shippingFeePaise: 0, totalPaise: 180000, orderStatus: "cancelled", paymentStatus: "pending", createdAt: at(20), updatedAt: at(19) },
    { orderNumber: "MH-4", user: ids.cy, items: [item("TH-1", "Wool Throw", 540000, 1)], subtotalPaise: 540000, shippingFeePaise: 0, totalPaise: 540000, orderStatus: "returned", paymentStatus: "refunded", createdAt: at(15), updatedAt: at(8) },
    { orderNumber: "MH-5", user: new ObjectId(), items: [item("X", "Orphan", 1000, 1)], subtotalPaise: 1000, shippingFeePaise: 0, totalPaise: 1000, orderStatus: "pending", paymentStatus: "pending", createdAt: at(2), updatedAt: at(2) },
    { orderNumber: "MH-6", user: ids.ann, items: [], subtotalPaise: 0, totalPaise: 0, orderStatus: "pending", createdAt: at(1), updatedAt: at(1) },
  ]);
  await db.collection("newsletters").insertMany([{ email: "News@Example.test", createdAt: at(9) }, { email: "news@example.test", createdAt: at(8) }, { email: "other@example.test", createdAt: at(7) }]);
  await db.collection("contacts").insertMany([
    { name: "Dee Q", email: "dee@example.test", whatsappNumber: "+919800000009", about: "Order", message: "Where is my parcel?", createdAt: at(2), updatedAt: at(2), repliedAt: null },
    { name: "Eve R", email: "eve@example.test", message: "Thanks, all good", repliedAt: at(1), createdAt: at(4), updatedAt: at(1) },
  ]);
  const counts = async () => Object.fromEntries(await Promise.all(["users", "orders", "newsletters", "contacts"].map(async (c) => [c, await db.collection(c).countDocuments()])));
  return { uri, counts, ids, stop: async () => { await client.close(); await mongo.stop(); } };
}

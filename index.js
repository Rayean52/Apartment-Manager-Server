require('dotenv').config()
const express = require('express')
const app = express()
const cors = require('cors')
const port = process.env.PORT || 3000
const { MongoClient, ServerApiVersion } = require('mongodb');
const { ObjectId } = require("mongodb");

// Middleware
app.use(cors());
app.use(express.json())

const password = process.env.DB_PASSWORD;
const user = process.env.DB_USER;


const uri = `mongodb+srv://${user}:${password}@database.ladqix6.mongodb.net/?retryWrites=true&w=majority&appName=Database`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    // All the APIs write below: 
    const mydb = client.db("ApartmentData")
    const apartments = mydb.collection("apartments")
    const agreements = mydb.collection("agreements")
    const payments = mydb.collection("payments")
    const coupons = mydb.collection("coupons")
    const announcements = mydb.collection("announcements")


    //Crud Operations here:

    app.post('/applications', async (req, res) => {
      try {
        const applicationData = req.body;
        console.log(applicationData)

        // Check if already applied
        const alreadyExists = await agreements.findOne({
          email: applicationData.email,
          apartment_no: applicationData.apartment_no
        });

        if (alreadyExists) {
          return res.status(409).json({ message: "You have already applied for this apartment." });
        }

        // Add status and timestamp
        applicationData.status = "pending";
        applicationData.createdAt = new Date();

        const result = await agreements.insertOne(applicationData);

        res.status(201).json({
          message: "Agreement request submitted successfully.",
          insertedId: result.insertedId
        });
      } catch (err) {
        console.error("POST /applications error:", err);
        res.status(500).json({ message: "Server error", error: err.message });
      }
    });


    app.post("/payment-history", async (req, res) => {
      const payment = req.body;
      try {
        const result = await payments.insertOne(payment);
        res.send({ insertedId: result.insertedId });
      } catch (error) {
        res.status(500).send({ message: "Error saving payment", error });
      }
    });

    app.post("/coupons", async (req, res) => {
      try {
        const { code, discount, description } = req.body;

        if (!code || !discount || !description) {
          return res.status(400).json({ message: "All fields (code, discount, description) are required." });
        }

        const newCoupon = {
          code,
          discount: Number(discount),
          description,
          createdAt: new Date()
        };

        const result = await coupons.insertOne(newCoupon);
        res.status(201).json({ insertedId: result.insertedId });
      } catch (error) {
        console.error("POST /coupons error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });


    app.post('/payment-history', async (req, res) => {
      try {
        const paymentData = req.body;

        // Add timestamp
        paymentData.paidAt = new Date();

        const result = await payments.insertOne(paymentData);

        res.status(201).json({
          message: "Payment saved successfully",
          insertedId: result.insertedId
        });
      } catch (error) {
        console.error("POST /payment-history error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });


    app.post("/announcements", async (req, res) => {
      try {
        const announcement = req.body;

        if (!announcement.title || !announcement.description) {
          return res.status(400).json({ message: "Title and description are required" });
        }

        announcement.createdAt = new Date();

        const result = await announcements.insertOne(announcement);
        res.status(201).json({ message: "Announcement posted", insertedId: result.insertedId });
      } catch (error) {
        console.error("POST /announcements error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });



    // GET /coupons - Fetch all coupons
    app.get("/coupons", async (req, res) => {
      try {
        const result = await coupons.find().sort({ _id: -1 }).toArray();
        res.status(200).json(result);
      } catch (error) {
        console.error("GET /coupons error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });


    app.get('/apartments', async (req, res) => {
      const result = await apartments.find().toArray();
      res.send(result);
    })


    app.get('/applications', async (req, res) => {
      try {
        const result = await agreements.find().sort({ _id: -1 }).toArray(); 
        res.status(200).json(result);
      } catch (error) {
        console.error("GET /applications error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });

    app.get('/applications-members', async (req, res) => {
      try {
        const result = await agreements
          .find({ role: "member" }) // Only fetch those with role = member
          .sort({ _id: -1 })        // Sort by newest first
          .toArray();

        res.status(200).json(result);
      } catch (error) {
        console.error("GET /applications error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });



    app.get('/coupons', async (req, res) => {
      try {
        const result = await coupons.find().limit(6).toArray(); // only 6 coupons
        res.status(200).json(result);
      } catch (err) {
        console.error('GET /coupons error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
      }
    });



    app.get('/coupons/:code', async (req, res) => {
      const { code } = req.params;

      try {
        const query = { couponCode: code };
        const coupon = await db.collection('coupons').findOne(query);

        if (!coupon) {
          return res.status(404).json({ message: 'Coupon not found' });
        }

        res.json(coupon);
      } catch (error) {
        console.error('Error fetching coupon:', error);
        res.status(500).json({ message: 'Server error while fetching coupon' });
      }
    });



    app.get('/payments/:email', async (req, res) => {
      try {
        const email = req.params.email;

        if (!email) {
          return res.status(400).json({ message: "Email parameter is required" });
        }

        const userPayments = await payments.find({ email }).toArray();

        res.status(200).json(userPayments);
      } catch (error) {
        console.error("GET /payments/:email error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });


    app.get('/announcements', async (req, res) => {
      try {
        const result = await announcements.find().sort({ createdAt: -1 }).toArray(); // latest first
        res.status(200).json(result);
      } catch (error) {
        console.error("GET /announcements error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });


    app.get('/user-role', async (req, res) => {
      try {
        const { email } = req.query;
        const result = await agreements.findOne({ email });

        if (!result) {
          return res.status(404).json({ message: 'User not found' });
        }

        return res.status(200).json({ role: result.role });
      } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
      }
    });


    app.get('/member-apartment', async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(400).json({ message: "Email query parameter is required" });
      }

      try {
        const agreement = await agreements.findOne({ email, role: 'member' });

        if (!agreement) {
          return res.status(404).json({ message: "No apartment found for this member" });
        }

        res.status(200).json(agreement);
      } catch (error) {
        console.error("GET /member-apartment error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });



    app.patch('/applications/status/:email', async (req, res) => {
      const email = req.params.email;
      const { status, role } = req.body;

      try {
        const result = await agreements.updateOne(
          { email },
          { $set: { status, role } }
        );

        res.status(200).json(result);
      } catch (error) {
        res.status(500).json({ message: "Failed to update status", error: error.message });
      }
    });


    app.patch('/applications/role/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const result = await agreements.updateOne(
          { _id: new ObjectId(id) },
          { $set: { role: "user" } }
        );

        res.status(200).json(result);
      } catch (error) {
        console.error("PATCH /applications/role/:id error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
      }
    });



    app.delete('/applications/:email', async (req, res) => {
      const email = req.params.email;

      try {
        const result = await agreements.deleteOne({ email });
        res.status(200).json(result);
      } catch (error) {
        res.status(500).json({ message: "Failed to delete", error: error.message });
      }
    });




    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res) => {
  res.send('Welcome to the Apartment Manager backend server')
})

app.listen(port, () => {
  console.log(`Apartment Manager app listening on port ${port}`)
})

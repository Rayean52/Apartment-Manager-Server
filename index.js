require('dotenv').config()
const express = require('express')
const app = express()
const cors = require('cors')
const port = process.env.PORT || 3000
const { MongoClient, ServerApiVersion } = require('mongodb');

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
    await client.connect();

    // All the APIs write below: 
    const mydb = client.db("ApartmentData")
    const apartments = mydb.collection("apartments")
    const agreements = mydb.collection("agreements")
    const payments = mydb.collection("payments")
    const coupons = mydb.collection("coupons")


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



    app.get('/apartments', async (req, res) => {
      const result = await apartments.find().toArray();
      res.send(result);
    })


    app.post("/payment-history", async (req, res) => {
      const payment = req.body;
      try {
        const result = await payments.insertOne(payment);
        res.send({ insertedId: result.insertedId });
      } catch (error) {
        res.status(500).send({ message: "Error saving payment", error });
      }
    });






    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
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

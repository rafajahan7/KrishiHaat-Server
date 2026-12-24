
import { connectDB, getDB, getClient } from "../config/db.js";

const TARGET_BATCH_COUNT = 20;

const demoData = [
  {
    title: "Seasonal Sweet Lychee",
    crop: "Lychee",
    category: "Fruit",
    season: "june",
    district: "Dinajpur",
    description: "Fresh, naturally sweet seasonal lychees harvested from local orchards.",
    totalKg: 450,
    pricePerKg: 180,
    minOrderKg: 5,
    deliveryCharge: 60,
  },
  {
    title: "Traditional Narsingdi Jackfruit",
    crop: "Jackfruit",
    category: "Fruit",
    season: "june",
    district: "Narsingdi",
    description: "Fresh traditional jackfruit collected from Narsingdi farms.",
    totalKg: 700,
    pricePerKg: 65,
    minOrderKg: 10,
    deliveryCharge: 80,
  },
  {
    title: "Madhupur Sweet Pineapple",
    crop: "Pineapple",
    category: "Fruit",
    season: "july",
    district: "Tangail",
    description: "Juicy and naturally sweet pineapples from Madhupur.",
    totalKg: 600,
    pricePerKg: 55,
    minOrderKg: 10,
    deliveryCharge: 70,
  },
  {
    title: "Fresh Seasonal Banana",
    crop: "Banana",
    category: "Fruit",
    season: "all year",
    district: "Bogura",
    description: "Freshly harvested bananas sourced from local farms.",
    totalKg: 500,
    pricePerKg: 45,
    minOrderKg: 10,
    deliveryCharge: 50,
  },
  {
    title: "Summer Watermelon Harvest",
    crop: "Watermelon",
    category: "Fruit",
    season: "april",
    district: "Chuadanga",
    description: "Fresh seasonal watermelons harvested at the right stage of ripeness.",
    totalKg: 1000,
    pricePerKg: 35,
    minOrderKg: 15,
    deliveryCharge: 100,
  },
  {
    title: "Fresh Farm Papaya",
    crop: "Papaya",
    category: "Fruit",
    season: "all year",
    district: "Jashore",
    description: "Fresh farm-grown papayas carefully harvested for local buyers.",
    totalKg: 400,
    pricePerKg: 50,
    minOrderKg: 10,
    deliveryCharge: 60,
  },
  {
    title: "Sweet Local Guava Harvest",
    crop: "Guava",
    category: "Fruit",
    season: "august",
    district: "Barishal",
    description: "Crisp and fresh seasonal guavas from local orchards.",
    totalKg: 350,
    pricePerKg: 70,
    minOrderKg: 5,
    deliveryCharge: 60,
  },
  {
    title: "Fresh Dragon Fruit Batch",
    crop: "Dragon Fruit",
    category: "Fruit",
    season: "july",
    district: "Rajshahi",
    description: "Fresh dragon fruits harvested from carefully maintained farms.",
    totalKg: 250,
    pricePerKg: 220,
    minOrderKg: 5,
    deliveryCharge: 70,
  },
  {
    title: "Organic Fresh Tomato Harvest",
    crop: "Tomato",
    category: "Vegetable",
    season: "winter",
    district: "Rangpur",
    description: "Fresh farm-picked tomatoes ready for local markets.",
    totalKg: 800,
    pricePerKg: 40,
    minOrderKg: 10,
    deliveryCharge: 70,
  },
  {
    title: "Fresh Potato Collection",
    crop: "Potato",
    category: "Vegetable",
    season: "winter",
    district: "Munshiganj",
    description: "Quality fresh potatoes collected from local agricultural farms.",
    totalKg: 1200,
    pricePerKg: 30,
    minOrderKg: 20,
    deliveryCharge: 100,
  },
  {
    title: "Premium Local Onion Harvest",
    crop: "Onion",
    category: "Vegetable",
    season: "winter",
    district: "Pabna",
    description: "Locally harvested onions prepared for direct pre-orders.",
    totalKg: 900,
    pricePerKg: 55,
    minOrderKg: 10,
    deliveryCharge: 80,
  },
  {
    title: "Fresh Green Chili Batch",
    crop: "Green Chili",
    category: "Vegetable",
    season: "all year",
    district: "Kushtia",
    description: "Fresh green chilies harvested from local vegetable farms.",
    totalKg: 300,
    pricePerKg: 90,
    minOrderKg: 5,
    deliveryCharge: 50,
  },
  {
    title: "Farm Fresh Eggplant",
    crop: "Eggplant",
    category: "Vegetable",
    season: "all year",
    district: "Mymensingh",
    description: "Fresh eggplants harvested and prepared for direct buyers.",
    totalKg: 500,
    pricePerKg: 45,
    minOrderKg: 10,
    deliveryCharge: 60,
  },
  {
    title: "Fresh Cucumber Harvest",
    crop: "Cucumber",
    category: "Vegetable",
    season: "summer",
    district: "Gazipur",
    description: "Crisp fresh cucumbers harvested from local farms.",
    totalKg: 450,
    pricePerKg: 35,
    minOrderKg: 10,
    deliveryCharge: 50,
  },
  {
    title: "Seasonal Cauliflower Batch",
    crop: "Cauliflower",
    category: "Vegetable",
    season: "winter",
    district: "Thakurgaon",
    description: "Fresh seasonal cauliflowers collected directly from farmers.",
    totalKg: 600,
    pricePerKg: 50,
    minOrderKg: 10,
    deliveryCharge: 70,
  },
  {
    title: "Fresh Green Cabbage Harvest",
    crop: "Cabbage",
    category: "Vegetable",
    season: "winter",
    district: "Kurigram",
    description: "Fresh green cabbages harvested from local agricultural fields.",
    totalKg: 700,
    pricePerKg: 35,
    minOrderKg: 10,
    deliveryCharge: 70,
  },
  {
    title: "Traditional Sweet Pumpkin",
    crop: "Pumpkin",
    category: "Vegetable",
    season: "all year",
    district: "Faridpur",
    description: "Freshly harvested pumpkins sourced from local farms.",
    totalKg: 850,
    pricePerKg: 32,
    minOrderKg: 15,
    deliveryCharge: 80,
  },
  {
    title: "Fresh Local Sweet Potato",
    crop: "Sweet Potato",
    category: "Vegetable",
    season: "winter",
    district: "Jhenaidah",
    description: "Fresh sweet potatoes collected directly from agricultural farms.",
    totalKg: 500,
    pricePerKg: 42,
    minOrderKg: 10,
    deliveryCharge: 60,
  },
  {
    title: "Premium Local Rice Harvest",
    crop: "Rice",
    category: "Grain",
    season: "winter",
    district: "Naogaon",
    description: "Freshly harvested local rice supplied directly from farming communities.",
    totalKg: 1500,
    pricePerKg: 48,
    minOrderKg: 25,
    deliveryCharge: 120,
  },
  {
    title: "Fresh Seasonal Mango Collection",
    crop: "Fazli Mango",
    category: "Fruit",
    season: "july",
    district: "Chapainawabganj",
    description: "Seasonal Fazli mangoes collected from local orchards.",
    totalKg: 650,
    pricePerKg: 95,
    minOrderKg: 5,
    deliveryCharge: 80,
  },
  {
    title: "Fresh Sweet Orange Harvest",
    crop: "Orange",
    category: "Fruit",
    season: "winter",
    district: "Sylhet",
    description: "Fresh seasonal oranges collected from local growers.",
    totalKg: 400,
    pricePerKg: 110,
    minOrderKg: 5,
    deliveryCharge: 70,
  },
  {
    title: "Fresh Seasonal Bottle Gourd",
    crop: "Bottle Gourd",
    category: "Vegetable",
    season: "all year",
    district: "Comilla",
    description: "Fresh bottle gourds harvested from local vegetable farms.",
    totalKg: 550,
    pricePerKg: 38,
    minOrderKg: 10,
    deliveryCharge: 60,
  },
];

async function seedDemoBatches() {
  let connected = false;

  try {
    await connectDB();
    connected = true;

    const db = getDB();
    const batchesCollection = db.collection("batches");
    const cropsCollection = db.collection("crops");

    const existingBatches = await batchesCollection.find({}).toArray();

    if (existingBatches.length > TARGET_BATCH_COUNT) {
      throw new Error(
        `Found ${existingBatches.length} batches. More than the target of ${TARGET_BATCH_COUNT}. No records were changed.`
      );
    }

    if (existingBatches.length === TARGET_BATCH_COUNT) {
      console.log("You already have exactly 20 batches. Nothing to insert.");
      return;
    }

    if (existingBatches.length === 0) {
      throw new Error(
        "No existing batches found. Add your real batches before running this seed script."
      );
    }

    const existingTitles = new Set(
      existingBatches.map((batch) => batch.title?.trim().toLowerCase())
    );

    const needed = TARGET_BATCH_COUNT - existingBatches.length;

    const batchesToCreate = demoData
      .filter(
        (item) => !existingTitles.has(item.title.trim().toLowerCase())
      )
      .slice(0, needed);

    if (batchesToCreate.length < needed) {
      throw new Error(
        `Not enough unique demo batches. Needed ${needed}, found ${batchesToCreate.length}. No batches were inserted.`
      );
    }

    // Create only crop records that do not already exist.
    const existingCrops = await cropsCollection.find({}).toArray();

    const cropMap = new Map(
      existingCrops.map((crop) => [crop.name.trim().toLowerCase(), crop])
    );

    const requiredCropNames = [
      ...new Set(batchesToCreate.map((batch) => batch.crop)),
    ];

    const missingCrops = requiredCropNames
      .filter((name) => !cropMap.has(name.trim().toLowerCase()))
      .map((name) => {
        const batch = batchesToCreate.find((item) => item.crop === name);

        return {
          name,
          category: batch.category,
          image: "",
          season: batch.season,
          description: `Fresh ${name.toLowerCase()} sourced from local farms in Bangladesh.`,
          isActive: true,
          createdAt: new Date(),
        };
      });

    if (missingCrops.length > 0) {
      await cropsCollection.insertMany(missingCrops);

      const insertedCrops = await cropsCollection
        .find({ name: { $in: requiredCropNames } })
        .toArray();

      for (const crop of insertedCrops) {
        cropMap.set(crop.name.trim().toLowerCase(), crop);
      }
    }

    const now = Date.now();

    const newBatches = batchesToCreate.map((item, index) => {
      const crop = cropMap.get(item.crop.trim().toLowerCase());

      if (!crop) {
        throw new Error(`Crop record not found for ${item.crop}.`);
      }

      const harvestDate = new Date(
        now + (20 + index * 3) * 24 * 60 * 60 * 1000
      )
        .toISOString()
        .slice(0, 10);

      return {
        cropId: crop._id,
        cropName: crop.name,
        category: crop.category,
        title: item.title,
        description: item.description,
        image: crop.image || "",
        district: item.district,
        harvestDate,
        totalKg: item.totalKg,
        availableKg: item.totalKg,
        pricePerKg: item.pricePerKg,
        minOrderKg: item.minOrderKg,
        deliveryCharge: item.deliveryCharge,
        status: "open",
        operatorName: "KrishiHaat Demo Operator",
        operatorEmail: "demo.operator@krishihaat.local",
        farmName: "KrishiHaat Demo Farms",
        createdAt: new Date(now + index * 1000),
      };
    });

    const result = await batchesCollection.insertMany(newBatches);

    const finalCount = await batchesCollection.countDocuments({});

    console.log("-----------------------------------");
    console.log("Demo batch seeding completed!");
    console.log(`New crops created: ${missingCrops.length}`);
    console.log(`New batches created: ${result.insertedCount}`);
    console.log(`Total batches now: ${finalCount}`);
    console.log("-----------------------------------");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (connected) {
      await getClient().close();
    }
  }
}

seedDemoBatches();

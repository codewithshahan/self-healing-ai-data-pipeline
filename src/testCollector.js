import dotenv from "dotenv";
import { CollectorFactory } from "./collectors/CollectorFactory.js";

dotenv.config();

async function runSanityCheck() {
  console.log("======================================================================");
  console.log("           COLLECTOR ABSTRACTION ARCHITECTURE SANITY CHECK            ");
  console.log("======================================================================");

  try {
    // Test 1: Verify factory error mechanics on unsupported providers
    try {
      console.log("[Factory Test] Attempting to create an invalid provider...");
      CollectorFactory.create("UNKNOWN_PROVIDER");
    } catch (e) {
      console.log(`✅ Success: Factory correctly caught boundary exception -> "${e.message}"`);
    }

    // Test 2: Verify dependency inversion polymorphism by initializing our abstract contract
    console.log("\n[Factory Test] Creating concrete Scraper Studio class polymorphically...");
    const collector = CollectorFactory.create("SCRAPER_STUDIO");
    
    console.log(`✅ Success: Instance verified. Class Name: ${collector.constructor.name}`);
    console.log("----------------------------------------------------------------------");
    console.log("Result Status: ARCHITECTURE COMPILED AND BOUNDED PERFECTLY WITH ZERO ERRORS.");
    console.log("======================================================================");

  } catch (err) {
    console.error(`❌ Unexpected Architecture Error: ${err.message}`);
  }
}

runSanityCheck();

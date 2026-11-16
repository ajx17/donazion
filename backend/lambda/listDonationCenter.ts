export async function handler() {
  // Put your two sample centers here.
    
    const centers = 
    [
        {"centerName": "Nick Furry Center", "itemCount": 1, "inventoryValue": 100},
        {"centerName": "Peter Sigma Center", "itemCount": 20, "inventoryValue": 420}
    ]
    
  // Put your return block here
    return {
        statusCode: 200,
        body: JSON.stringify({ donationCenters: centers }),
    }
}
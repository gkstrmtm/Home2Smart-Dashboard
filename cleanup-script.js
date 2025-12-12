
const API_URL = 'https://backend-tabari-ropers-projects-6f2e090b.vercel.app/api/v1';

async function cleanupTestResources() {
    console.log("Fetching training resources...");
    try {
        const response = await fetch(`${API_URL}?action=training`);
        const data = await response.json();
        
        if (!data.ok || !data.training) {
            console.error("Failed to fetch training data");
            return;
        }

        const testKeywords = ['Test', 'Node', 'Debug', 'Copilot'];
        const resourcesToDelete = data.training.filter(r => 
            testKeywords.some(k => r.Title.includes(k) || r.Description?.includes(k))
        );

        console.log(`Found ${resourcesToDelete.length} test resources to delete.`);

        for (const resource of resourcesToDelete) {
            console.log(`Deleting: ${resource.Title} (${resource.Resource_ID})`);
            
            const deleteResp = await fetch(`${API_URL}?action=deleteTraining`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resourceId: resource.Resource_ID })
            });
            
            const deleteData = await deleteResp.json();
            console.log(`Deleted ${resource.Resource_ID}:`, deleteData.ok);
        }
        
        return resourcesToDelete;

    } catch (error) {
        console.error("Error:", error);
    }
}

cleanupTestResources();

// Wait for the HTML to fully load before running scripts
document.addEventListener('DOMContentLoaded', () => {

    // --- PAGE DETECTION ---
    // Check which page we are on by looking for specific IDs
    const missionForm = document.getElementById('missionForm');
    const rosterBody = document.getElementById('rosterBody');

    if (missionForm) {
        initSignupPage();
    }

    if (rosterBody) {
        initRosterPage();
    }
});

// ==========================================
// PAGE 1 LOGIC: SIGNUP FORM
// ==========================================
function initSignupPage() {
    const form = document.getElementById('missionForm');

    form.addEventListener('submit', function(e) {
        e.preventDefault(); // Prevent default page reload
        
        let isValid = true;

        // Reset error messages visually
        document.querySelectorAll('.error').forEach(el => el.style.display = 'none');

        // Grab user inputs
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const role = document.getElementById('role').value;
        const destination = document.getElementById('destination').value;
        
        // 1. Validation: Check required fields and email format
        if (!name) { 
            document.getElementById('nameError').style.display = 'block'; 
            isValid = false; 
        }
        
        const emailPattern = /^[^ ]+@[^ ]+\.[a-z]{2,3}$/;
        if (!email.match(emailPattern)) { 
            document.getElementById('emailError').style.display = 'block'; 
            isValid = false; 
        }
        
        if (!role) { 
            document.getElementById('roleError').style.display = 'block'; 
            isValid = false; 
        }
        
        if (!destination) { 
            document.getElementById('destError').style.display = 'block'; 
            isValid = false; 
        }

        // 2. Save Data if Validation Passes
        if (isValid) {
            const astronaut = {
                id: Date.now(), // Generate unique ID
                name: name,
                email: email,
                role: role,
                destination: destination,
                experience: document.querySelector('input[name="experience"]:checked').value
            };

            // Retrieve existing data, append new data, and save back to localStorage
            let roster = JSON.parse(localStorage.getItem('spaceRoster')) || [];
            roster.push(astronaut);
            localStorage.setItem('spaceRoster', JSON.stringify(roster));

            // Redirect user to the roster page
            window.location.href = 'roster.html';
        }
    });
}

// ==========================================
// PAGE 2 LOGIC: ROSTER TABLE
// ==========================================
function initRosterPage() {
    const tbody = document.getElementById('rosterBody');
    const roleFilter = document.getElementById('roleFilter');
    const clearDataBtn = document.getElementById('clearDataBtn');
    
    // Initial render on page load
    renderTable();

    // INTERACTIVE FEATURE 1: Filtering
    roleFilter.addEventListener('change', renderTable);
    
    // INTERACTIVE FEATURE 2: Clear All Data
    clearDataBtn.addEventListener('click', () => {
        if(confirm("CRITICAL WARNING: Are you sure you want to delete all mission data?")) {
            localStorage.removeItem('spaceRoster'); // Wipe storage
            renderTable(); // Re-render empty table
        }
    });

    // --- NEW: FETCH AND DISPLAY MISSIONS ---
    const missionBody = document.getElementById('missionBody');

    async function loadMissions() {
        try {
            // Fetch the text file (Must be in the same folder)
            const response = await fetch('space_missions_data.txt');
            
            if (!response.ok) throw new Error("File not found");
            
            const textData = await response.text();
            const rows = textData.trim().split('\n'); // Split into rows
            
            missionBody.innerHTML = ''; // Clear the "loading" message
            
            // Loop through rows, skipping the first row (headers)
            for (let i = 1; i < rows.length; i++) {
                const cols = rows[i].split(','); 
                
                // Ensure the row has the correct number of columns
                if (cols.length >= 6) {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><strong>${cols[1]}</strong></td>
                        <td>${cols[2]}</td>
                        <td>${cols[3]} to ${cols[4]}</td>
                        <td>${cols[5]}</td>
                    `;
                    missionBody.appendChild(tr);
                }
            }
        } catch (error) {
            console.error("Comm link failed.", error);
            missionBody.innerHTML = `<tr><td colspan="4" class="error" style="display:block; text-align:center;">Failed to load mission data. Are you running a local web server?</td></tr>`;
        }
    }

    // Execute the fetch
    loadMissions();

    // Helper Function: Get data from storage
    function getRoster() {
        return JSON.parse(localStorage.getItem('spaceRoster')) || [];
    }

    // Helper Function: Render table rows based on filter
    function renderTable() {
        const roster = getRoster();
        const filter = roleFilter.value;
        
        tbody.innerHTML = ''; // Clear current rows

        // Apply selected filter
        const filteredRoster = filter === 'All' ? roster : roster.filter(a => a.role === filter);

        if (filteredRoster.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No crew members found.</td></tr>`;
        } else {
            filteredRoster.forEach(astronaut => {
                const tr = document.createElement('tr');
                
                tr.innerHTML = `
                    <td><strong>${astronaut.name}</strong></td>
                    <td>${astronaut.role}</td>
                    <td>${astronaut.destination}</td>
                    <td>${astronaut.experience}</td>
                    <td>${astronaut.email}</td>
                    <td><button class="action-btn delete-btn" data-id="${astronaut.id}">EJECT</button></td>
                `;
                tbody.appendChild(tr);
            });

            // INTERACTIVE FEATURE 3: Deleting individual rows
            document.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = parseInt(this.getAttribute('data-id'));
                    expelCrewMember(id);
                });
            });
        }

        // Update footer statistics
        updateSummary(roster.length, filteredRoster.length, filter);
    }

    // Logic to delete a single crew member
    function expelCrewMember(id) {
        if(confirm("Are you sure you want to eject this crew member out of the airlock?")) {
            let roster = getRoster();
            roster = roster.filter(astronaut => astronaut.id !== id);
            localStorage.setItem('spaceRoster', JSON.stringify(roster));
            renderTable(); // Re-render to show update
        }
    }

    // Logic to update the footer counts
    function updateSummary(totalCount, filteredCount, filterValue) {
        document.getElementById('crewCount').innerText = `Total Crew Database: ${totalCount}`;
        const summaryText = filterValue === 'All' 
            ? 'Displaying all active personnel.' 
            : `Displaying ${filteredCount} personnel assigned as ${filterValue}.`;
        document.getElementById('crewSummary').innerText = summaryText;
    }
}
/**************************************************************
 * HOME2SMART - SERVICE TECH HIRING DASHBOARD (v1.0)
 * 
 * Complete applicant tracking system for service technician recruitment.
 * 
 * DATA FLOW:
 * 1. Indeed → Phone Screen → GoHighLevel Form → Webhook → This Script
 * 2. Script parses & writes to Candidate_Master + Screening_Log
 * 3. Dashboard UI reads from sheets, writes interviews & hours directly
 * 
 * FEATURES:
 * - Webhook receiver for GHL screening form
 * - REST API for dashboard (GET/POST)
 * - Candidate pipeline tracking (NEW → SCREENED → INTERVIEWED → HIRED/REJECTED)
 * - Interview logging
 * - VA hours tracking
 * - Debug logging
 **************************************************************/

/* --------------------------- CONFIG --------------------------- */
const CONFIG = {
  // Optional: set the exact Google Sheet ID to bind this app to.
  // If left blank, the script will fall back to SpreadsheetApp.getActive().
  // Example: '1N7iSOF9JY_874vUKE16Kl31f61I6BMB3bHfiVtglsQE'
  SHEET_ID: '',
  SHEETS: {
    MASTER: 'Candidate_Master',
    SCREENING: 'Screening_Log',
    INTERVIEW: 'Interview_Log',
    HOURS: 'VA_Hours_Log',
    DEBUG: 'Debug',
    SCREENING_FORM: 'Screening_Form_Responses',
    INTERVIEW_FORM: 'Interview_Form_Responses',
    AI_PROFILES: 'AI_Candidate_Profiles',
    RAW_PAYLOADS: 'Raw_Payloads',
    TRAINING: 'Training_Resources',
    TASKS: 'Tasks',
    ARCHIVE: 'Candidate_Archive'
  },
  TZ: 'America/New_York',
  VA_NAME: 'ROSEL',
  COMPANY_EMAIL: 'hiring@home2smart.com',
  AI: {
    MODEL: 'gpt-4', // Using GPT-4 for better analysis
    MAX_TOKENS: 500, // Reduced for brevity (~375 words, ~2000 chars)
    TEMPERATURE: 0.7
  }
};

/* -------------------------- SHEET HEADERS -------------------------- */
const HEADERS = {
  'Candidate_Master': [
    'Candidate_ID', 'First_Name', 'Last_Name', 'Phone', 'Email', 'Source',
    'Current_Stage', 'Screening_Date', 'Interview_Date', 'Notes_Concerns',
    'Tools_Requirements_Met', 'Experience_Level', 'Commute_OK',
    'Weekday_Daytime_Available', 'Evening_Saturday_Available', 'Screening_Outcome',
    'Interview_Outcome', 'Interview_Notes', 'Technical_Assessment',
    'Next_Action', 'Next_Action_Date', 'Owner', 'Created_At', 'Updated_At'
  ],
  'Candidate_Archive': [
    'Candidate_ID', 'First_Name', 'Last_Name', 'Phone', 'Email', 'Source',
    'Current_Stage', 'Screening_Date', 'Interview_Date', 'Notes_Concerns',
    'Tools_Requirements_Met', 'Experience_Level', 'Commute_OK',
    'Weekday_Daytime_Available', 'Evening_Saturday_Available', 'Screening_Outcome',
    'Interview_Outcome', 'Interview_Notes', 'Technical_Assessment',
    'Next_Action', 'Next_Action_Date', 'Owner', 'Created_At', 'Updated_At',
    'Archived_At', 'Archive_Reason'
  ],
  'Screening_Log': [
    'Log_ID', 'Candidate_ID', 'Timestamp', 'First_Name', 'Last_Name', 'Phone', 'Email',
    'Notes_Concerns', 'Tools_Requirements_Met', 'Experience_Level', 'Commute_OK',
    'Weekday_Daytime_Available', 'Evening_Saturday_Available', 'Screening_Outcome',
    'Raw_Payload', 'Logged_By'
  ],
  'Interview_Log': [
    'Interview_ID', 'Candidate_ID', 'First_Name', 'Last_Name', 'Interview_Date', 'Interview_Type', 
    'Duration_Minutes', 'Technical_Assessment', 'Interview_Outcome', 'Interview_Notes', 
    'Next_Steps', 'Interviewed_By', 'Logged_At'
  ],
  'VA_Hours_Log': [
    'Entry_ID', 'Date', 'Hours', 'Tasks', 'Logged_By', 'Logged_At', 'AI_Summary'
  ],
  'Debug': [
    'Timestamp', 'Type', 'Source', 'Message', 'Payload_ID', 'Metadata'
  ],
  'Raw_Payloads': [
    'Payload_ID', 'Timestamp', 'Form_Type', 'Candidate_Name', 'Phone', 'Raw_JSON'
  ],
  'Screening_Form_Responses': [
    'Timestamp',
    'First_Name',
    'Last_Name',
    'Phone',
    'Email',
    'Tools requirements met?',
    'Experience ≥ 2 years?',
    'Commute to jobs OK?',
    'Weekday daytime available?',
    'Evenings/Saturdays OK?',
    'Outcome',
    'Notes',
    'Candidate_ID'
  ],
  'Interview_Form_Responses': [
    'Interview_ID',
    'Candidate_ID',
    'Full_Name',
    'Phone',
    'Email',
    'Tell me about your hands-on experience with smart home tech or similar installs.',
    'Which types of jobs are you most confident handling? Why?',
    'Are there any types of jobs you\'d prefer to avoid? Why?',
    'Walk me through how you troubleshoot a situation where something doesn\'t go as planned.',
    'Do you currently own the required tools to complete standard install jobs?',
    'How many jobs per week do you want to take?',
    'Are you working another job? How will you balance both?',
    'Have you worked 1099 before? How do you feel about managing that responsibility?',
    'Do you have reliable transportation and a smartphone for communication and navigation?',
    'VA Notes / Interview Observations',
    'Timestamp'
  ],
  'AI_Candidate_Profiles': [
    'Candidate_ID',
    'Profile_Generated_At',
    'AI_Model_Used',
    'Profile_Summary',
    'Strengths',
    'Concerns',
    'Fit_Score',
    'Recommendation',
    'Full_Analysis',
    'Raw_Prompt_Used',
    'Error_Log',
    'Manual_Decision',
    'Decision_Date',
    'Decision_By',
    'Decision_Notes'
  ],
  'Training_Resources': [
    'Resource_ID',
    'Title',
    'Type',
    'URL',
    'Description',
    'Category',
    'Order',
    'Created_At',
    'Created_By'
  ],
  'Tasks': [
    'Task_ID',
    'Title',
    'Type',
    'Content',
    'URL',
    'Description',
    'Status',
    'Priority',
    'Assigned_To',
    'Due_Date',
    'Category',
    'Order',
    'Created_At',
    'Created_By',
    'Completed_At',
    'Completed_By'
  ]
};

/* -------------------------- UTILITY FUNCTIONS -------------------------- */

function ss_() {
  try {
    if (CONFIG.SHEET_ID && String(CONFIG.SHEET_ID).trim()) {
      return SpreadsheetApp.openById(String(CONFIG.SHEET_ID).trim());
    }
  } catch (e) {
    // Log but don't fail: fall back to active spreadsheet
    try {
      logDebug_('WARN', 'ss_OPEN_BY_ID_FAIL', 'Failed to open spreadsheet by ID. Falling back to active spreadsheet.', {
        error: e.toString()
      });
    } catch (ignore) {}
  }
  return SpreadsheetApp.getActive();
}

function sheet_(name) {
  return ss_().getSheetByName(name);
}

function nowIso_() {
  return Utilities.formatDate(new Date(), CONFIG.TZ, "yyyy-MM-dd'T'HH:mm:ss");
}

function generateId_(prefix) {
  // Add random suffix to prevent duplicates if called rapidly
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return prefix + '-' + timestamp + '-' + random;
}

function normalizePhone_(phone) {
  if (!phone) return '';
  return String(phone).replace(/\D/g, '');
}

function normalizeEmail_(email) {
  if (!email) return '';
  return String(email).toLowerCase().trim();
}

/**
 * Consolidate interview Q&A into formatted notes
 */
function consolidateInterviewNotes_(formData) {
  const notes = [];
  
  if (formData.techExperience) {
    notes.push(`Tech Experience: ${formData.techExperience}`);
  }
  if (formData.confidentJobs) {
    notes.push(`Confident Jobs: ${formData.confidentJobs}`);
  }
  if (formData.avoidJobs) {
    notes.push(`Avoid Jobs: ${formData.avoidJobs}`);
  }
  if (formData.troubleshootMindset) {
    notes.push(`Troubleshooting Approach: ${formData.troubleshootMindset}`);
  }
  if (formData.jobFrequency) {
    notes.push(`Job Frequency Preference: ${formData.jobFrequency}`);
  }
  if (formData.jobBalance) {
    notes.push(`Job Balance Strategy: ${formData.jobBalance}`);
  }
  if (formData.past1099) {
    notes.push(`1099 Experience: ${formData.past1099}`);
  }
  if (formData.vaNotes) {
    notes.push(`VA Notes: ${formData.vaNotes}`);
  }
  
  return notes.length > 0 ? notes.join('\n\n') : 'Tech interview completed';
}

/**
 * Extract technical assessment from interview responses
 */
function extractTechnicalAssessment_(formData) {
  const assessment = [];
  
  if (formData.ownTools) {
    assessment.push(`Tools: ${formData.ownTools}`);
  }
  if (formData.troubleshootMindset) {
    assessment.push(`Troubleshooting: ${formData.troubleshootMindset}`);
  }
  if (formData.transportAndPhone) {
    assessment.push(`Transport/Phone: ${formData.transportAndPhone}`);
  }
  
  return assessment.length > 0 ? assessment.join(' | ') : 'See interview responses';
}

/**
 * Check for duplicate submissions within last 5 minutes
 * Prevents GHL webhook retries from creating duplicate records
 */
function checkForDuplicate_(firstName, lastName, normalizedPhone) {
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    if (!masterSheet) {
      logDebug_('WARN', 'checkDuplicate_NO_SHEET', '⚠️ Master sheet not found, skipping duplicate check');
      return { isDuplicate: false };
    }
    
    const data = masterSheet.getDataRange().getValues();
    if (data.length <= 1) {
      // No candidates yet
      return { isDuplicate: false };
    }
    
    const headers = data[0];
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - (5 * 60 * 1000)); // 5 minutes
    
    // Check last 50 rows for recent duplicates (most efficient)
    const recentRows = data.slice(-50).reverse(); // Most recent first
    
    for (let i = 0; i < recentRows.length; i++) {
      const row = recentRows[i];
      
      // Get row data
      const rowFirstName = String(row[1] || '').trim().toLowerCase();
      const rowLastName = String(row[2] || '').trim().toLowerCase();
      const rowPhone = normalizePhone_(row[3]);
      const rowCreatedAt = row[22]; // Created_At column
      
      // Check if name + phone match
      const firstNameMatch = rowFirstName === String(firstName).trim().toLowerCase();
      const lastNameMatch = rowLastName === String(lastName).trim().toLowerCase();
      const phoneMatch = rowPhone === normalizedPhone;
      
      if (firstNameMatch && lastNameMatch && phoneMatch) {
        // Found potential duplicate - check timing
        const submissionDate = new Date(rowCreatedAt);
        const isRecent = submissionDate > fiveMinutesAgo;
        
        if (isRecent) {
          const minutesSince = Math.round((now - submissionDate) / 60000);
          
          logDebug_('WARN', 'checkDuplicate_FOUND', '⚠️ Recent duplicate found', {
            candidateId: row[0],
            firstName: row[1],
            lastName: row[2],
            phone: rowPhone,
            submittedAt: rowCreatedAt,
            minutesSince: minutesSince
          });
          
          return {
            isDuplicate: true,
            existingCandidateId: row[0],
            existingDate: rowCreatedAt,
            minutesSince: minutesSince
          };
        } else {
          logDebug_('INFO', 'checkDuplicate_OLD_MATCH', 'Found matching candidate but submission is old (>5 min)', {
            candidateId: row[0],
            submittedAt: rowCreatedAt
          });
        }
      }
    }
    
    logDebug_('SUCCESS', 'checkDuplicate_UNIQUE', '✅ No recent duplicates found');
    return { isDuplicate: false };
    
  } catch (error) {
    logDebug_('ERROR', 'checkDuplicate_ERROR', '❌ Error checking duplicates', {
      error: error.toString()
    });
    // On error, allow processing to continue (fail open)
    return { isDuplicate: false };
  }
}

/**
 * Enhanced debug logging function with extensive detail capture
 * @param {string} type - INFO, WARN, ERROR, SUCCESS
 * @param {string} source - Function name or module
 * @param {string} message - Human-readable message
 * @param {object} payload - Additional data to log
 * @param {object} metadata - Optional metadata (duration, user, etc.)
 */
function logDebug_(type, source, message, payload, metadata) {
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Logger.log('DEBUG SHEET NOT FOUND - Creating on next init');
      Logger.log(`[${type}] ${source}: ${message}`);
      return;
    }
    
    const timestamp = nowIso_();
    const metadataStr = metadata ? JSON.stringify(metadata, null, 2) : '';
    
    // Handle payload: if it's large (webhook data), store in Raw_Payloads sheet
    let payloadReference = '';
    if (payload && Object.keys(payload).length > 5) {
      // This is likely a webhook payload - store separately
      const payloadId = storeRawPayload_(payload, timestamp);
      payloadReference = payloadId;
    } else if (payload) {
      // Small payload - store inline (truncated)
      const payloadStr = JSON.stringify(payload, null, 2);
      payloadReference = payloadStr.length > 200 
        ? payloadStr.substring(0, 200) + '... [truncated]'
        : payloadStr;
    }
    
    debugSheet.appendRow([
      timestamp,
      type,
      source,
      message,
      payloadReference,
      metadataStr
    ]);
    
    // Also log to Apps Script logger for real-time debugging
    Logger.log(`[${timestamp}] [${type}] ${source}: ${message}`);
    if (payload && Object.keys(payload).length <= 5) {
      Logger.log('Payload: ' + JSON.stringify(payload));
    }
    
  } catch (e) {
    Logger.log('❌ Failed to log debug: ' + e.toString());
    Logger.log(`Original log: [${type}] ${source}: ${message}`);
  }
}

/**
 * Store raw payload in dedicated sheet and return reference ID
 */
function storeRawPayload_(payload, timestamp) {
  try {
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet) {
      Logger.log('⚠️ Raw_Payloads sheet not found - payload not stored separately');
      return 'SHEET_NOT_FOUND';
    }
    
    const payloadId = generateId_('PAYLOAD');
    const formType = payload.formType || detectFormType_(payload) || 'UNKNOWN';
    const candidateName = `${payload.firstName || payload.first_name || ''} ${payload.lastName || payload.last_name || ''}`.trim() || 'Unknown';
    const phone = payload.phone || payload.phoneNumber || payload.phone_number || '';
    const rawJson = JSON.stringify(payload, null, 2);
    
    payloadSheet.appendRow([
      payloadId,
      timestamp,
      formType,
      candidateName,
      phone,
      rawJson
    ]);
    
    return payloadId;
    
  } catch (e) {
    Logger.log('❌ Failed to store raw payload: ' + e.toString());
    return 'STORAGE_FAILED';
  }
}

/**
 * Log webhook receipt with full details
 */
function logWebhookReceived_(e) {
  const details = {
    method: e ? e.parameter : 'NO_EVENT_OBJECT',
    postData: e && e.postData ? {
      type: e.postData.type,
      length: e.postData.length,
      contents: e.postData.contents
    } : 'NO_POST_DATA',
    parameters: e && e.parameter ? e.parameter : {},
    queryString: e && e.queryString ? e.queryString : '',
    contentLength: e && e.contentLength ? e.contentLength : 0
  };
  
  logDebug_('INFO', 'WEBHOOK_RECEIVED', 'Webhook incoming request captured', details);
  return details;
}

/**
 * Log field mapping attempts
 */
function logFieldMapping_(rawPayload, mappedData, missingFields) {
  logDebug_('INFO', 'FIELD_MAPPING', 'Field mapping analysis', {
    rawFields: Object.keys(rawPayload || {}),
    mappedFields: Object.keys(mappedData || {}),
    missingRequired: missingFields || [],
    rawSample: rawPayload
  });
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/* -------------------------- SHEET INITIALIZATION -------------------------- */

/**
 * RUN THIS FIRST - Creates all sheets with proper headers
 */
function Admin_Initialize_All_Sheets() {
  const ss = ss_();
  const results = [];
  
  try {
    Object.keys(HEADERS).forEach(sheetName => {
      let sheet = ss.getSheetByName(sheetName);
      
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        results.push('✅ Created sheet: ' + sheetName);
      } else {
        results.push('ℹ️ Sheet exists: ' + sheetName);
      }
      
      // Set headers
      const headers = HEADERS[sheetName];
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
      
      results.push('   📋 Set ' + headers.length + ' headers');
    });
    
    const summary = '✅ INITIALIZATION COMPLETE!\n\n' + results.join('\n');
    Logger.log(summary);
    Browser.msgBox('Sheet Initialization', summary, Browser.Buttons.OK);
    
    return { ok: true, message: summary };
    
  } catch (e) {
    const error = '❌ FAILED: ' + e.toString();
    Logger.log(error);
    Browser.msgBox('Error', error, Browser.Buttons.OK);
    return { ok: false, error: error };
  }
}

/* -------------------------- WEBHOOK RECEIVER (GHL Form) -------------------------- */

function processScreeningSubmission_(formData, rawPayload) {
  logDebug_('INFO', 'processScreening_START', '📝 Starting screening submission processing', {
    candidate: `${formData.firstName} ${formData.lastName}`
  });
  
  // Normalize data FIRST for duplicate checking
  const normalizedPhone = normalizePhone_(formData.phone);
  const normalizedEmail = normalizeEmail_(formData.email);
  
  logDebug_('INFO', 'processScreening_NORMALIZE', 'Data normalized', {
    originalPhone: formData.phone,
    normalizedPhone: normalizedPhone,
    originalEmail: formData.email,
    normalizedEmail: normalizedEmail
  });
  
  // === CHECK FOR DUPLICATE SUBMISSION ===
  const duplicateCheck = checkForDuplicate_(formData.firstName, formData.lastName, normalizedPhone);
  
  if (duplicateCheck.isDuplicate) {
    logDebug_('WARN', 'processScreening_DUPLICATE', '⚠️ DUPLICATE SUBMISSION DETECTED - Skipping processing', {
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: normalizedPhone,
      existingCandidateId: duplicateCheck.existingCandidateId,
      existingSubmissionDate: duplicateCheck.existingDate,
      timeSinceLastSubmission: duplicateCheck.minutesSince + ' minutes'
    });
    
    // Return existing candidate ID without creating duplicate
    return { 
      candidateId: duplicateCheck.existingCandidateId,
      isDuplicate: true,
      message: 'Duplicate submission prevented'
    };
  }
  
  logDebug_('SUCCESS', 'processScreening_UNIQUE', '✅ Unique submission confirmed - proceeding', {
    firstName: formData.firstName,
    lastName: formData.lastName,
    phone: normalizedPhone
  });
  
  // Generate IDs
  const candidateId = generateId_('CAND');
  const logId = generateId_('LOG');
  const timestamp = nowIso_();
  
  logDebug_('INFO', 'processScreening_IDS', 'Generated IDs', {
    candidateId: candidateId,
    logId: logId,
    timestamp: timestamp
  });
  
  try {
    // === STEP 1: Write to Screening_Log (audit trail) ===
    logDebug_('INFO', 'processScreening_LOG', '📋 Writing to Screening_Log sheet');
    const screeningSheet = sheet_(CONFIG.SHEETS.SCREENING);
    
    if (!screeningSheet) {
      logDebug_('ERROR', 'processScreening_LOG', '❌ Screening_Log sheet not found!');
      throw new Error('Screening_Log sheet not found. Run Admin_Initialize_All_Sheets() first.');
    }
    
    screeningSheet.appendRow([
      logId,
      candidateId,
      timestamp,
      formData.firstName,
      formData.lastName,
      normalizedPhone,
      normalizedEmail,
      formData.notesConcerns,
      formData.toolsRequirements,
      formData.experienceLevel,
      formData.commuteOK,
      formData.weekdayAvailable,
      formData.eveningSaturdayAvailable,
      formData.outcome,
      JSON.stringify(rawPayload),
      CONFIG.VA_NAME
    ]);
    
    logDebug_('SUCCESS', 'processScreening_LOG', '✅ Screening_Log row written', {
      logId: logId,
      candidateId: candidateId
    });
    
    // === STEP 2: Write to Screening_Form_Responses (raw form data) ===
    logDebug_('INFO', 'processScreening_FORM', '📝 Writing to Screening_Form_Responses sheet');
    const screeningFormSheet = sheet_(CONFIG.SHEETS.SCREENING_FORM);
    
    if (!screeningFormSheet) {
      logDebug_('WARN', 'processScreening_FORM', '⚠️ Screening_Form_Responses sheet not found - skipping');
    } else {
      screeningFormSheet.appendRow([
        timestamp,                              // Timestamp
        formData.firstName,                     // First_Name
        formData.lastName,                      // Last_Name
        normalizedPhone,                        // Phone
        normalizedEmail,                        // Email
        formData.toolsRequirements || '',       // Tools_Requirements_Met
        formData.experienceLevel || '',         // Experience_Level
        formData.commuteOK || '',               // Commute_OK
        formData.weekdayAvailable || '',        // Weekday_Availability
        formData.eveningSaturdayAvailable || '', // Evening_Saturday_Availability
        formData.outcome || '',                 // Outcome
        formData.notesConcerns || '',           // Notes
        candidateId                             // Candidate_ID (for reference)
      ]);
      
      logDebug_('SUCCESS', 'processScreening_FORM', '✅ Screening_Form_Responses row written', {
        candidateId: candidateId
      });
    }
    
    // === STEP 3: Write to Candidate_Master ===
    logDebug_('INFO', 'processScreening_MASTER', '👤 Writing to Candidate_Master sheet');
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    
    if (!masterSheet) {
      logDebug_('ERROR', 'processScreening_MASTER', '❌ Candidate_Master sheet not found!');
      throw new Error('Candidate_Master sheet not found. Run Admin_Initialize_All_Sheets() first.');
    }
    
    masterSheet.appendRow([
      candidateId,
      formData.firstName,
      formData.lastName,
      normalizedPhone,
      normalizedEmail,
      'Indeed', // Source
      'SCREENED', // Current_Stage
      timestamp, // Screening_Date
      '', // Interview_Date
      formData.notesConcerns,
      formData.toolsRequirements,
      formData.experienceLevel,
      formData.commuteOK,
      formData.weekdayAvailable,
      formData.eveningSaturdayAvailable,
      formData.outcome,
      '', // Interview_Outcome
      '', // Interview_Notes
      '', // Technical_Assessment
      '', // Next_Action
      '', // Next_Action_Date
      CONFIG.VA_NAME, // Owner
      timestamp, // Created_At
      timestamp  // Updated_At
    ]);
    
    logDebug_('SUCCESS', 'processScreening_MASTER', '✅ Candidate_Master row written', {
      candidateId: candidateId,
      stage: 'SCREENED'
    });
    
    // === STEP 4: Sync to Supabase Database ===
    try {
      logDebug_('INFO', 'processScreening_SUPABASE', '🔄 Syncing candidate to Supabase database');
      const candidateData = {
        Candidate_ID: candidateId,
        First_Name: formData.firstName,
        Last_Name: formData.lastName,
        Phone: normalizedPhone || null,
        Email: normalizedEmail || null,
        Source: 'Indeed',
        Current_Stage: 'SCREENED',
        Screening_Date: timestamp,
        Interview_Date: null,
        Notes_Concerns: formData.notesConcerns || null,
        Tools_Requirements_Met: formData.toolsRequirements === 'Yes' || formData.toolsRequirements === true,
        Experience_Level: formData.experienceLevel || null,
        Commute_OK: formData.commuteOK === 'Yes' || formData.commuteOK === true,
        Weekday_Daytime_Available: formData.weekdayAvailable === 'Yes' || formData.weekdayAvailable === true,
        Evening_Saturday_Available: formData.eveningSaturdayAvailable === 'Yes' || formData.eveningSaturdayAvailable === true,
        Screening_Outcome: formData.outcome || null,
        Interview_Outcome: null,
        Interview_Notes: null,
        Technical_Assessment: null,
        Next_Action: null,
        Next_Action_Date: null,
        Owner: CONFIG.VA_NAME || null,
        Created_At: timestamp,
        Updated_At: timestamp
      };
      
      const supabaseResult = insertToSupabase_('Candidate_Master', candidateData);
      if (supabaseResult.ok) {
        logDebug_('SUCCESS', 'processScreening_SUPABASE', '✅ Candidate synced to Supabase database');
      } else {
        logDebug_('WARN', 'processScreening_SUPABASE', '⚠️ Failed to sync to Supabase (non-blocking)', {
          error: supabaseResult.error,
          status: supabaseResult.status
        });
        // Don't throw - sheet write succeeded, database sync failure is logged but doesn't block
      }
    } catch (supabaseError) {
      logDebug_('WARN', 'processScreening_SUPABASE_ERROR', '⚠️ Supabase sync error (non-blocking)', {
        error: supabaseError.toString()
      });
      // Don't throw - sheet write succeeded, continue
    }
    
    // === STEP 5: Success ===
    logDebug_('SUCCESS', 'processScreening_COMPLETE', '✅ Screening submission complete', {
      candidateId: candidateId,
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: normalizedPhone,
      email: normalizedEmail
    });
    
    return { candidateId: candidateId };
    
  } catch (error) {
    logDebug_('ERROR', 'processScreening_FATAL', '❌ Failed to process screening', {
      errorMessage: error.toString(),
      errorStack: error.stack,
      candidateId: candidateId,
      formData: formData
    });
    throw error;
  }
}

/**
 * Process interview form submission
 */
function processInterviewSubmission_(formData, rawPayload) {
  const timestamp = nowIso_();
  const interviewId = generateId_('INT');
  
  logDebug_('INFO', 'processInterview_START', '🎤 Processing interview submission', {
    candidate: `${formData.firstName} ${formData.lastName}`,
    phone: formData.phone
  });
  
  try {
    // === ROBUST CANDIDATE MATCHING (3-TIER CASCADE) ===
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const masterData = masterSheet.getDataRange().getValues();
    const masterHeaders = masterData[0];
    
    let candidateId = null;
    let candidateRowIndex = null;
    let matchType = 'NONE';
    
    const normalizedPhone = normalizePhone_(formData.phone);
    const normalizedEmail = normalizeEmail_(formData.email || '');
    const formFirstName = formData.firstName.toLowerCase().trim();
    const formLastName = formData.lastName.toLowerCase().trim();
    
    // TIER 1: Phone match (primary - most reliable)
    for (let i = 1; i < masterData.length; i++) {
      const rowPhone = normalizePhone_(masterData[i][3]); // Phone is column D (index 3)
      if (rowPhone === normalizedPhone && rowPhone.length >= 10) {
        candidateId = masterData[i][0];
        candidateRowIndex = i + 1;
        matchType = 'PHONE';
        logDebug_('SUCCESS', 'processInterview_MATCH_PHONE', '✅ Matched candidate by phone', {
          candidateId: candidateId,
          phone: normalizedPhone,
          rowIndex: candidateRowIndex
        });
        break;
      }
    }
    
    // TIER 2: Name + Email fuzzy match (fallback if phone mismatch)
    if (!candidateId) {
      for (let i = 1; i < masterData.length; i++) {
        const rowFirstName = (masterData[i][1] || '').toLowerCase().trim();
        const rowLastName = (masterData[i][2] || '').toLowerCase().trim();
        const rowEmail = normalizeEmail_(masterData[i][4] || ''); // Email is column E (index 4)
        
        const firstNameMatch = rowFirstName === formFirstName;
        const lastNameMatch = rowLastName === formLastName;
        const emailMatch = rowEmail === normalizedEmail && normalizedEmail.length > 0;
        
        // Match if BOTH names match OR email matches
        if ((firstNameMatch && lastNameMatch) || emailMatch) {
          candidateId = masterData[i][0];
          candidateRowIndex = i + 1;
          matchType = emailMatch ? 'EMAIL' : 'NAME';
          logDebug_('WARN', 'processInterview_MATCH_FALLBACK', '⚠️ Matched by name/email (phone mismatch)', {
            candidateId: candidateId,
            matchType: matchType,
            submittedPhone: formData.phone,
            masterPhone: masterData[i][3],
            rowIndex: candidateRowIndex
          });
          break;
        }
      }
    }
    
    // TIER 3: No match - create new candidate (edge case: interview before screening)
    if (!candidateId) {
      candidateId = generateId_('CAND');
      matchType = 'NEW';
      
      logDebug_('WARN', 'processInterview_NO_MATCH', '⚠️ Interview submitted before screening - creating new candidate', {
        candidateId: candidateId,
        name: `${formData.firstName} ${formData.lastName}`,
        phone: formData.phone,
        email: formData.email
      });
      
      // Create new Candidate_Master row with interview data only
      masterSheet.appendRow([
        candidateId,                                      // A: Candidate_ID
        formData.firstName,                               // B: First_Name
        formData.lastName,                                // C: Last_Name
        formData.phone,                                   // D: Phone
        formData.email || '',                             // E: Email
        'INTERVIEW_DIRECT',                               // F: Source
        'INTERVIEWED',                                    // G: Current_Stage
        '',                                               // H: Screening_Date (empty)
        timestamp,                                        // I: Interview_Date
        '',                                               // J: Hired_Date (empty)
        '',                                               // K: Tools_Requirements (unknown)
        '',                                               // L: Experience_Level (unknown)
        '',                                               // M: Commute_OK (unknown)
        '',                                               // N: Weekday_Availability (unknown)
        '',                                               // O: Evening_Saturday_Availability (unknown)
        '',                                               // P: Screening_Outcome (skipped)
        'PENDING',                                        // Q: Interview_Outcome (default to PENDING)
        consolidateInterviewNotes_(formData),             // R: Interview_Notes
        extractTechnicalAssessment_(formData),            // S: Technical_Assessment
        '',                                               // T: Position_Offered (pending)
        '',                                               // U: Offer_Accepted (pending)
        '',                                               // V: Notes (empty)
        timestamp,                                        // W: Created_At
        timestamp                                         // X: Updated_At
      ]);
      
      candidateRowIndex = masterSheet.getLastRow();
      
      logDebug_('SUCCESS', 'processInterview_NEW_CANDIDATE', '✅ Created new candidate from interview', {
        candidateId: candidateId,
        rowIndex: candidateRowIndex
      });
    }
    
    // === STEP 1: Write to Interview_Form_Responses ===
    const interviewFormSheet = sheet_(CONFIG.SHEETS.INTERVIEW_FORM);
    if (interviewFormSheet) {
      interviewFormSheet.appendRow([
        interviewId,                                    // Column A: Interview_ID
        candidateId,                                    // Column B: Candidate_ID
        `${formData.firstName} ${formData.lastName}`,   // Column C: Full_Name
        normalizedPhone,                                // Column D: Phone ✅ FIXED
        normalizedEmail,                                // Column E: Email ✅ FIXED
        formData.techExperience || '',                  // Column F: Q1
        formData.confidentJobs || '',                   // Column G: Q2
        formData.avoidJobs || '',                       // Column H: Q3
        formData.troubleshootMindset || '',             // Column I: Q4
        formData.ownTools || '',                        // Column J: Q5
        formData.jobFrequency || '',                    // Column K: Q6
        formData.jobBalance || '',                      // Column L: Q7
        formData.past1099 || '',                        // Column M: Q8
        formData.transportAndPhone || '',               // Column N: Q9
        formData.vaNotes || '',                         // Column O: VA Notes
        timestamp                                       // Column P: Timestamp
      ]);
      
      logDebug_('SUCCESS', 'processInterview_FORM_LOG', '✅ Interview form response logged', {
        interviewId: interviewId,
        phone: normalizedPhone
      });
    }
    
    // === STEP 2: Write to Interview_Log ===
    const interviewLogSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
    if (interviewLogSheet) {
      interviewLogSheet.appendRow([
        interviewId,                                    // Interview_ID
        candidateId,                                    // Candidate_ID
        formData.firstName,                             // First_Name
        formData.lastName,                              // Last_Name
        timestamp,                                      // Interview_Date
        'Tech Interview',                               // Interview_Type
        30,                                             // Duration_Minutes (default)
        extractTechnicalAssessment_(formData),          // Technical_Assessment
        'PENDING',                                      // Interview_Outcome (default to PENDING)
        consolidateInterviewNotes_(formData),           // Interview_Notes
        '',                                             // Next_Steps (empty for now)
        CONFIG.VA_NAME,                                 // Interviewed_By
        timestamp                                       // Logged_At
      ]);
      
      logDebug_('SUCCESS', 'processInterview_LOG', '✅ Interview logged', {
        interviewId: interviewId,
        candidateName: `${formData.firstName} ${formData.lastName}`
      });
    }
    
    // === STEP 3: Update Candidate_Master with Interview Data ===
    // Only update if candidate was matched (not NEW)
    if (matchType !== 'NEW') {
      masterSheet.getRange(candidateRowIndex, 7).setValue('INTERVIEWED'); // G: Current_Stage
      masterSheet.getRange(candidateRowIndex, 9).setValue(timestamp); // I: Interview_Date
      masterSheet.getRange(candidateRowIndex, 17).setValue('PENDING'); // Q: Interview_Outcome (default to PENDING)
      masterSheet.getRange(candidateRowIndex, 18).setValue(consolidateInterviewNotes_(formData)); // R: Interview_Notes
      masterSheet.getRange(candidateRowIndex, 19).setValue(extractTechnicalAssessment_(formData)); // S: Technical_Assessment
      masterSheet.getRange(candidateRowIndex, 24).setValue(timestamp); // X: Updated_At
      
      logDebug_('SUCCESS', 'processInterview_MASTER_UPDATE', '✅ Candidate_Master updated with interview data', {
        candidateId: candidateId,
        matchType: matchType,
        newStage: 'INTERVIEWED',
        rowIndex: candidateRowIndex
      });
      
      // === STEP 3.5: Sync Interview Update to Supabase Database ===
      try {
        logDebug_('INFO', 'processInterview_SUPABASE_UPDATE', '🔄 Syncing interview update to Supabase database');
        const updateData = {
          Current_Stage: 'INTERVIEWED',
          Interview_Date: timestamp,
          Interview_Outcome: 'PENDING',
          Interview_Notes: consolidateInterviewNotes_(formData),
          Technical_Assessment: extractTechnicalAssessment_(formData),
          Updated_At: timestamp
        };
        
        const supabaseResult = updateSupabase_('Candidate_Master', 'Candidate_ID', candidateId, updateData);
        if (supabaseResult.ok) {
          logDebug_('SUCCESS', 'processInterview_SUPABASE_UPDATE', '✅ Interview update synced to Supabase');
        } else {
          logDebug_('WARN', 'processInterview_SUPABASE_UPDATE', '⚠️ Failed to sync interview update (non-blocking)', {
            error: supabaseResult.error,
            status: supabaseResult.status
          });
        }
      } catch (supabaseError) {
        logDebug_('WARN', 'processInterview_SUPABASE_UPDATE_ERROR', '⚠️ Supabase update sync error (non-blocking)', {
          error: supabaseError.toString()
        });
        // Don't throw - sheet update succeeded, continue
      }
    } else {
      // New candidate - create in database with interview data
      logDebug_('INFO', 'processInterview_NEW_CREATE', 'ℹ️ Creating new candidate in database with interview data', {
        candidateId: candidateId,
        rowIndex: candidateRowIndex
      });
      
      // === STEP 3.5: Sync New Candidate to Supabase Database ===
      try {
        logDebug_('INFO', 'processInterview_SUPABASE_CREATE', '🔄 Syncing new candidate to Supabase database');
        const candidateData = {
          Candidate_ID: candidateId,
          First_Name: formData.firstName,
          Last_Name: formData.lastName,
          Phone: normalizedPhone || null,
          Email: normalizedEmail || null,
          Source: 'Indeed',
          Current_Stage: 'INTERVIEWED',
          Screening_Date: null,
          Interview_Date: timestamp,
          Notes_Concerns: null,
          Tools_Requirements_Met: null,
          Experience_Level: null,
          Commute_OK: null,
          Weekday_Daytime_Available: null,
          Evening_Saturday_Available: null,
          Screening_Outcome: null,
          Interview_Outcome: 'PENDING',
          Interview_Notes: consolidateInterviewNotes_(formData),
          Technical_Assessment: extractTechnicalAssessment_(formData),
          Next_Action: null,
          Next_Action_Date: null,
          Owner: CONFIG.VA_NAME || null,
          Created_At: timestamp,
          Updated_At: timestamp
        };
        
        const supabaseResult = insertToSupabase_('Candidate_Master', candidateData);
        if (supabaseResult.ok) {
          logDebug_('SUCCESS', 'processInterview_SUPABASE_CREATE', '✅ New candidate synced to Supabase database');
        } else {
          logDebug_('WARN', 'processInterview_SUPABASE_CREATE', '⚠️ Failed to sync new candidate (non-blocking)', {
            error: supabaseResult.error,
            status: supabaseResult.status
          });
        }
      } catch (supabaseError) {
        logDebug_('WARN', 'processInterview_SUPABASE_CREATE_ERROR', '⚠️ Supabase create sync error (non-blocking)', {
          error: supabaseError.toString()
        });
        // Don't throw - sheet write succeeded, continue
      }
    }
    
    // === STEP 4: Success ===
    logDebug_('SUCCESS', 'processInterview_COMPLETE', '🎉 Interview processed successfully', {
      candidateId: candidateId,
      interviewId: interviewId,
      candidate: `${formData.firstName} ${formData.lastName}`,
      phone: formData.phone,
      matchType: matchType,
      matched: matchType !== 'NEW'
    });
    
    return { 
      candidateId: candidateId, 
      interviewId: interviewId,
      matched: matchType !== 'NEW',
      matchType: matchType
    };
    
  } catch (error) {
    logDebug_('ERROR', 'processInterview_FATAL', '❌ Failed to process interview', {
      errorMessage: error.toString(),
      errorStack: error.stack,
      formData: formData
    });
    throw error;
  }
}

/* -------------------------- DASHBOARD API (GET) -------------------------- */

// Actions to skip logging (auto-refresh every 30 seconds)
const QUIET_ACTIONS = ['candidates', 'aiProfiles', 'training', 'tasks', 'recentHours'];

function doGet(e) {
  const startTime = Date.now();
  
  try {
    const action = e.parameter.action || '';
    
    // Only log non-refresh actions to reduce Debug sheet spam
    if (!QUIET_ACTIONS.includes(action)) {
      logDebug_('INFO', 'doGet_START', '📥 GET request received', {
        action: action || 'SERVE_HTML',
        parameters: e.parameter
      });
    }
    
    // If no action, serve the HTML dashboard with server-injected API_URL
    if (!action) {
      const t = HtmlService.createTemplateFromFile('Index');
      try {
        t.API_URL = ScriptApp.getService().getUrl();
      } catch (e2) {
        // In rare cases this can fail in certain contexts; leave API_URL undefined
        try { logDebug_('WARN', 'doGet_API_URL_INJECT_FAIL', 'Could not inject API_URL; client will use fallback.', { error: e2.toString() }); } catch(ignore) {}
      }
      return t.evaluate()
        .setTitle('Home2Smart - Service Tech Hiring Dashboard')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    
    // API endpoints
    let result;
    switch (action) {
      case 'candidates':
        logDebug_('INFO', 'doGet_CANDIDATES', '📋 Fetching candidates', { stage: e.parameter.stage });
        result = getCandidates_(e.parameter.stage);
        break;
        
      case 'candidate':
        logDebug_('INFO', 'doGet_CANDIDATE', '👤 Fetching candidate details', { id: e.parameter.id });
        result = getCandidateDetails_(e.parameter.id);
        break;
        
      case 'hours':
        logDebug_('INFO', 'doGet_HOURS', '⏱️ Fetching hours log', { month: e.parameter.month });
        result = getHoursLog_(e.parameter.month);
        break;
        
      case 'aiProfile':
        logDebug_('INFO', 'doGet_AI_PROFILE', '🤖 Fetching AI profile', { id: e.parameter.id });
        result = getAICandidateProfile_(e.parameter.id);
        break;
        
      case 'aiProfiles':
        logDebug_('INFO', 'doGet_AI_PROFILES', '🤖 Fetching all AI profiles');
        result = getAllAIProfiles_();
        break;
        
      case 'updateDecision':
        logDebug_('INFO', 'doGet_UPDATE_DECISION', '📝 Updating manual decision', { 
          candidateId: e.parameter.candidateId,
          decision: e.parameter.decision 
        });
        result = updateManualDecision_(
          e.parameter.candidateId, 
          e.parameter.decision, 
          e.parameter.notes || ''
        );
        break;
        
      case 'training':
        logDebug_('INFO', 'doGet_TRAINING', '📚 Fetching training resources');
        result = getTrainingResources_();
        break;
        
      case 'tasks':
        logDebug_('INFO', 'doGet_TASKS', '📋 Fetching tasks');
        result = getTasks_();
        break;
        
      case 'recentHours':
        logDebug_('INFO', 'doGet_RECENT_HOURS', '⏱️ Fetching recent hours');
        result = getRecentHours_();
        break;
        
      case 'updateTaskStatus':
        logDebug_('INFO', 'doGet_UPDATE_TASK_STATUS', '🔄 Updating task status', {
          taskId: e.parameter.taskId,
          status: e.parameter.status
        });
        result = updateTaskStatus_(e.parameter.taskId, e.parameter.status);
        break;
        
      case 'archiveCandidate':
        logDebug_('INFO', 'doGet_ARCHIVE_CANDIDATE', '📦 Archiving candidate', {
          candidateId: e.parameter.candidateId,
          reason: e.parameter.reason
        });
        result = Admin_Archive_Candidate(e.parameter.candidateId, e.parameter.reason);
        break;
        
      case 'initArchive':
        logDebug_('INFO', 'doGet_INIT_ARCHIVE', '🗂️ Initializing archive sheet');
        result = Admin_Initialize_Archive_Sheet();
        break;
        
      case 'reanalyzeHours':
        logDebug_('INFO', 'doGet_REANALYZE_HOURS', '🔄 Reanalyzing recent hours with new AI prompt');
        const count = parseInt(e.parameter.count) || 3;
        result = Admin_Reanalyze_Recent_Hours(count);
        break;

      case 'refineTask':
        logDebug_('INFO', 'doGet_REFINE_TASK', '✨ Refining task description');
        result = refineTaskDescription_(e.parameter.title, e.parameter.description);
        break;

      case 'refineExistingTask':
        logDebug_('INFO', 'doGet_REFINE_EXISTING_TASK', '✨ Refining existing task with feedback');
        result = refineExistingTask_(e.parameter.taskId, e.parameter.feedback);
        break;

      case 'addTask':
        logDebug_('INFO', 'doGet_ADD_TASK', '➕ Adding new task');
        // Parse JSON payload if present, otherwise use parameters
        let taskData = {};
        if (e.postData && e.postData.contents) {
          taskData = JSON.parse(e.postData.contents);
        } else {
          taskData = {
            title: e.parameter.title,
            description: e.parameter.description,
            priority: e.parameter.priority,
            dueDate: e.parameter.dueDate
          };
        }
        result = addTask_(taskData);
        break;
        
      default:
        logDebug_('WARN', 'doGet_UNKNOWN', '⚠️ Unknown action', { action: action });
        return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
    }
    
    // Only log completion for non-refresh actions
    if (!QUIET_ACTIONS.includes(action)) {
      const duration = Date.now() - startTime;
      logDebug_('SUCCESS', 'doGet_COMPLETE', '✅ GET request completed', null, { 
        duration: duration + 'ms',
        action: action 
      });
    }
    
    return jsonResponse_(result);
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logDebug_('ERROR', 'doGet_FATAL', '❌ GET request failed', {
      error: error.toString(),
      stack: error.stack,
      parameters: e.parameter
    }, { duration: duration + 'ms' });
    
    return jsonResponse_({ ok: false, error: error.toString() });
  }
}

function getCandidates_(stageFilter) {
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    
    // Check if sheet exists
    if (!masterSheet) {
      logDebug_('ERROR', 'getCandidates_NO_SHEET', '❌ Candidate_Master sheet not found');
      return { ok: false, error: 'Candidate_Master sheet not found. Run Admin_Initialize_All_Sheets() first.', candidates: [] };
    }
    
    const data = masterSheet.getDataRange().getValues();
    
    // Check if sheet has data
    if (data.length <= 1) {
      logDebug_('INFO', 'getCandidates_EMPTY', 'ℹ️ No candidates in database yet');
      return { ok: true, candidates: [] };
    }
    
    const headers = data[0];
    const candidates = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const candidate = {};
      
      headers.forEach((header, idx) => {
        candidate[header] = row[idx];
      });
      
      // Filter by stage if specified
      if (stageFilter && stageFilter !== 'all' && candidate.Current_Stage !== stageFilter) {
        continue;
      }
      
      candidates.push(candidate);
    }
    
    logDebug_('SUCCESS', 'getCandidates_SUCCESS', `✅ Retrieved ${candidates.length} candidates`);
    return { ok: true, candidates: candidates };
    
  } catch (error) {
    logDebug_('ERROR', 'getCandidates_ERROR', '❌ Error fetching candidates', { error: error.toString() });
    return { ok: false, error: error.toString(), candidates: [] };
  }
}

function getCandidateDetails_(candidateId) {
  if (!candidateId) {
    return { ok: false, error: 'Missing candidateId' };
  }
  
  // Get master record
  const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
  const masterData = masterSheet.getDataRange().getValues();
  const masterHeaders = masterData[0];
  
  let candidate = null;
  
  for (let i = 1; i < masterData.length; i++) {
    if (masterData[i][0] === candidateId) {
      candidate = {};
      masterHeaders.forEach((header, idx) => {
        candidate[header] = masterData[i][idx];
      });
      break;
    }
  }
  
  if (!candidate) {
    return { ok: false, error: 'Candidate not found' };
  }
  
  // Get screening history
  const screeningSheet = sheet_(CONFIG.SHEETS.SCREENING);
  const screeningData = screeningSheet.getDataRange().getValues();
  const screeningHeaders = screeningData[0];
  
  const screeningHistory = [];
  for (let i = 1; i < screeningData.length; i++) {
    if (screeningData[i][1] === candidateId) { // Candidate_ID column
      const entry = {};
      screeningHeaders.forEach((header, idx) => {
        entry[header] = screeningData[i][idx];
      });
      screeningHistory.push(entry);
    }
  }
  
  // Get interview history
  const interviewSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
  const interviewData = interviewSheet.getDataRange().getValues();
  const interviewHeaders = interviewData[0];
  
  const interviewHistory = [];
  for (let i = 1; i < interviewData.length; i++) {
    if (interviewData[i][1] === candidateId) { // Candidate_ID column
      const entry = {};
      interviewHeaders.forEach((header, idx) => {
        entry[header] = interviewData[i][idx];
      });
      interviewHistory.push(entry);
    }
  }
  
  return {
    ok: true,
    candidate: candidate,
    screeningHistory: screeningHistory,
    interviewHistory: interviewHistory
  };
}

function getHoursLog_(month) {
  const hoursSheet = sheet_(CONFIG.SHEETS.HOURS);
  const data = hoursSheet.getDataRange().getValues();
  const headers = data[0];
  
  const entries = [];
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const entry = {};
    
    headers.forEach((header, idx) => {
      entry[header] = row[idx];
    });
    
    // Filter by month if specified
    if (month) {
      const entryDate = new Date(entry.Date);
      const entryMonth = Utilities.formatDate(entryDate, CONFIG.TZ, 'yyyy-MM');
      if (entryMonth !== month) {
        continue;
      }
    }
    
    entries.push(entry);
  }
  
  return { ok: true, entries: entries };
}

/**
 * Get AI profile for a candidate (API endpoint)
 */
function getAICandidateProfile_(candidateId) {
  if (!candidateId) {
    return { ok: false, error: 'Missing candidateId' };
  }
  
  try {
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (!profileSheet) {
      return { ok: false, error: 'AI_Candidate_Profiles sheet not found' };
    }
    
    const data = profileSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find most recent profile for this candidate
    let profile = null;
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][0] === candidateId) {
        profile = {};
        headers.forEach((header, idx) => {
          profile[header] = data[i][idx];
        });
        break;
      }
    }
    
    if (!profile) {
      return { ok: false, error: 'No AI profile found for this candidate', candidateId: candidateId };
    }
    
    return { ok: true, profile: profile };
    
  } catch (error) {
    return { ok: false, error: error.toString() };
  }
}

/**
 * Get all AI profiles (API endpoint for Reports tab)
 */
function getAllAIProfiles_() {
  try {
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (!profileSheet) {
      logDebug_('ERROR', 'getAllAIProfiles_NO_SHEET', '❌ AI_Candidate_Profiles sheet not found');
      return { ok: false, error: 'AI_Candidate_Profiles sheet not found. Run Admin_Initialize_All_Sheets() first.', profiles: [] };
    }
    
    const data = profileSheet.getDataRange().getValues();
    if (data.length <= 1) {
      logDebug_('INFO', 'getAllAIProfiles_EMPTY', 'ℹ️ No AI profiles generated yet');
      return { ok: true, profiles: [] };
    }
    
    const headers = data[0];
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const masterData = masterSheet ? masterSheet.getDataRange().getValues() : [];
    const masterHeaders = masterData.length > 0 ? masterData[0] : [];
    
    // Build profiles array with candidate info
    const profiles = [];
    for (let i = 1; i < data.length; i++) {
      const profile = {};
      headers.forEach((header, idx) => {
        profile[header] = data[i][idx];
      });
      
      // Enrich with candidate name, phone, email from Candidate_Master
      if (masterData.length > 0) {
        const candidateId = profile.Candidate_ID;
        for (let j = 1; j < masterData.length; j++) {
          if (masterData[j][0] === candidateId) {
            const fnIdx = masterHeaders.indexOf('First_Name');
            const lnIdx = masterHeaders.indexOf('Last_Name');
            const phoneIdx = masterHeaders.indexOf('Phone');
            const emailIdx = masterHeaders.indexOf('Email');
            
            profile.Candidate_Name = `${masterData[j][fnIdx] || ''} ${masterData[j][lnIdx] || ''}`.trim();
            profile.Phone = masterData[j][phoneIdx] || '';
            profile.Email = masterData[j][emailIdx] || '';
            break;
          }
        }
      }
      
      profiles.push(profile);
    }
    
    logDebug_('SUCCESS', 'getAllAIProfiles_SUCCESS', `✅ Retrieved ${profiles.length} AI profiles`);
    return { ok: true, profiles: profiles };
    
  } catch (error) {
    logDebug_('ERROR', 'getAllAIProfiles_ERROR', '❌ Error fetching AI profiles', { error: error.toString() });
    return { ok: false, error: error.toString(), profiles: [] };
  }
}

/**
 * Get all training resources
 */
function getTrainingResources_() {
  try {
    const trainingSheet = sheet_(CONFIG.SHEETS.TRAINING);
    
    if (!trainingSheet) {
      logDebug_('ERROR', 'getTrainingResources_NO_SHEET', '❌ Training_Resources sheet not found');
      return { ok: false, error: 'Training_Resources sheet not found. Run Admin_Initialize_All_Sheets() first.', resources: [] };
    }
    
    const data = trainingSheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      logDebug_('INFO', 'getTrainingResources_EMPTY', 'ℹ️ No training resources yet');
      return { ok: true, resources: [] };
    }
    
    const headers = data[0];
    const resources = [];
    
    for (let i = 1; i < data.length; i++) {
      const resource = {};
      headers.forEach((header, idx) => {
        resource[header] = data[i][idx];
      });
      resources.push(resource);
    }
    
    // Sort by Order field
    resources.sort((a, b) => (a.Order || 999) - (b.Order || 999));
    
    logDebug_('SUCCESS', 'getTrainingResources_SUCCESS', `✅ Retrieved ${resources.length} training resources`);
    return { ok: true, resources: resources };
    
  } catch (error) {
    logDebug_('ERROR', 'getTrainingResources_ERROR', '❌ Error fetching training resources', { error: error.toString() });
    return { ok: false, error: error.toString(), resources: [] };
  }
}

/**
 * TEST: Simple tasks endpoint to verify it works
 */
function TEST_Tasks_Endpoint() {
  Logger.log('Testing getTasks_() function...');
  const result = getTasks_();
  Logger.log('Result: ' + JSON.stringify(result));
  return result;
}

/**
 * Get all tasks
 */
function getTasks_() {
  try {
    logDebug_('INFO', 'getTasks_START', '🔍 Starting getTasks_ function');
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    
    if (!tasksSheet) {
      logDebug_('ERROR', 'getTasks_NO_SHEET', '❌ Tasks sheet not found');
      return { ok: false, error: 'Tasks sheet not found. Run Admin_Initialize_All_Sheets() first.', tasks: [] };
    }
    
    const data = tasksSheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      logDebug_('INFO', 'getTasks_EMPTY', 'ℹ️ No tasks yet');
      return { ok: true, tasks: [] };
    }
    
    const headers = data[0];
    const tasks = [];
    
    for (let i = 1; i < data.length; i++) {
      const task = {};
      headers.forEach((header, idx) => {
        task[header] = data[i][idx];
      });
      tasks.push(task);
    }
    
    // Sort by Priority (High > Medium > Low), then by Order
    const priorityOrder = { 'HIGH': 1, 'MEDIUM': 2, 'LOW': 3 };
    tasks.sort((a, b) => {
      const priorityDiff = (priorityOrder[a.Priority] || 999) - (priorityOrder[b.Priority] || 999);
      if (priorityDiff !== 0) return priorityDiff;
      return (a.Order || 999) - (b.Order || 999);
    });
    
    logDebug_('SUCCESS', 'getTasks_SUCCESS', `✅ Retrieved ${tasks.length} tasks`);
    return { ok: true, tasks: tasks };
    
  } catch (error) {
    logDebug_('ERROR', 'getTasks_ERROR', '❌ Error fetching tasks', { error: error.toString() });
    return { ok: false, error: error.toString(), tasks: [] };
  }
}

/**
 * Add a new task to the sheet
 */
function addTask_(taskData) {
  try {
    logDebug_('INFO', 'addTask_START', '➕ Adding new task', taskData);
    
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    if (!tasksSheet) {
      return { ok: false, error: 'Tasks sheet not found' };
    }
    
    const headers = tasksSheet.getRange(1, 1, 1, tasksSheet.getLastColumn()).getValues()[0];
    const newRow = [];
    const taskId = generateId_('TASK');
    const timestamp = nowIso_();
    
    headers.forEach(header => {
      if (header === 'Task_ID') newRow.push(taskId);
      else if (header === 'Title') newRow.push(taskData.title || 'Untitled Task');
      else if (header === 'Description') newRow.push(taskData.description || '');
      else if (header === 'Priority') newRow.push(taskData.priority || 'MEDIUM');
      else if (header === 'Due_Date') newRow.push(taskData.dueDate || '');
      else if (header === 'Status') newRow.push('PENDING');
      else if (header === 'Created_At') newRow.push(timestamp);
      else if (header === 'Created_By') newRow.push('Manager'); // Assuming manager adds it
      else if (header === 'Type') newRow.push('TEXT');
      else newRow.push(''); // Empty for other columns
    });
    
    tasksSheet.appendRow(newRow);
    SpreadsheetApp.flush();
    
    logDebug_('SUCCESS', 'addTask_COMPLETE', '✅ Task added successfully', { taskId: taskId });
    return { ok: true, taskId: taskId };
    
  } catch (error) {
    logDebug_('ERROR', 'addTask_ERROR', '❌ Error adding task', { error: error.toString() });
    return { ok: false, error: error.toString() };
  }
}

/**
 * AI: Refine a rough task description into a professional SOP
 */
function refineTaskDescription_(title, rawDescription) {
  try {
    const apiKey = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
    if (!apiKey) return { ok: false, error: 'No API Key' };
    
    const prompt = `You are an expert Operations Manager.
    
    Your goal is to take a rough task idea and turn it into a clear, actionable Standard Operating Procedure (SOP) for a Virtual Assistant.
    
    TASK TITLE: "${title}"
    ROUGH NOTES: "${rawDescription}"
    
    OUTPUT FORMAT:
    Create a structured description with:
    1. **Objective**: One clear sentence on what needs to be done.
    2. **Steps**: Numbered list of specific actions.
    3. **Definition of Done**: How do they know they are finished?
    
    TONE: Professional, clear, encouraging.
    
    Return ONLY the text of the description. No JSON, no markdown code blocks. Just the formatted text ready to paste into a task manager.`;

    const response = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'post',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify({
        model: CONFIG.AI.MODEL,
        messages: [{
          role: 'system',
          content: 'You are an Operations Manager AI. You clarify vague tasks into clear SOPs.'
        }, {
          role: 'user',
          content: prompt
        }],
        temperature: 0.3,
        max_tokens: 400
      }),
      muteHttpExceptions: true
    });
    
    const result = JSON.parse(response.getContentText());
    if (result.error) throw new Error(result.error.message);
    
    return { ok: true, refinedDescription: result.choices[0].message.content.trim() };
    
  } catch (error) {
    logDebug_('ERROR', 'refineTask_ERROR', '❌ AI Refine failed', { error: error.toString() });
    return { ok: false, error: error.toString() };
  }
}

/**
 * Update task status (PENDING, IN_PROGRESS, COMPLETED)
 */
function updateTaskStatus_(taskId, newStatus) {
  try {
    logDebug_('INFO', 'updateTaskStatus_START', '🔄 Updating task status', { taskId: taskId, newStatus: newStatus });
    
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    if (!tasksSheet) {
      logDebug_('ERROR', 'updateTaskStatus_NO_SHEET', '❌ Tasks sheet not found');
      return { ok: false, error: 'Tasks sheet not found' };
    }
    
    const data = tasksSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find column indices
    const taskIdCol = headers.indexOf('Task_ID');
    const statusCol = headers.indexOf('Status');
    const completedAtCol = headers.indexOf('Completed_At');
    
    if (taskIdCol === -1 || statusCol === -1) {
      logDebug_('ERROR', 'updateTaskStatus_MISSING_COLUMNS', '❌ Required columns not found');
      return { ok: false, error: 'Task_ID or Status column not found' };
    }
    
    // Find the task row
    let taskRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (data[i][taskIdCol] === taskId) {
        taskRow = i + 1; // +1 for 1-based row index
        break;
      }
    }
    
    if (taskRow === -1) {
      logDebug_('WARN', 'updateTaskStatus_NOT_FOUND', '⚠️ Task not found', { taskId: taskId });
      return { ok: false, error: 'Task not found: ' + taskId };
    }
    
    // Update status
    tasksSheet.getRange(taskRow, statusCol + 1).setValue(newStatus);
    
    // If marking as completed, set Completed_At timestamp
    if (newStatus === 'COMPLETED' && completedAtCol !== -1) {
      tasksSheet.getRange(taskRow, completedAtCol + 1).setValue(new Date());
    }
    // If marking as not completed, clear Completed_At timestamp
    else if (newStatus !== 'COMPLETED' && completedAtCol !== -1) {
      tasksSheet.getRange(taskRow, completedAtCol + 1).setValue('');
    }
    
    logDebug_('SUCCESS', 'updateTaskStatus_SUCCESS', '✅ Task status updated', { taskId: taskId, newStatus: newStatus });
    return { ok: true, message: 'Task status updated successfully' };
    
  } catch (error) {
    logDebug_('ERROR', 'updateTaskStatus_ERROR', '❌ Error updating task status', { 
      error: error.toString(),
      taskId: taskId,
      newStatus: newStatus
    });
    return { ok: false, error: error.toString() };
  }
}

/**
 * Auto-assign Task_IDs to any rows missing them
 * GUARANTEES: No duplicate IDs will ever be created
 * Returns: { ok: boolean, updated: number, message: string }
 */
function autoAssignTaskIds_() {
  try {
    logDebug_('INFO', 'autoAssignTaskIds_START', '🔍 Checking for tasks without IDs');
    
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    if (!tasksSheet) {
      logDebug_('ERROR', 'autoAssignTaskIds_NO_SHEET', '❌ Tasks sheet not found');
      return { ok: false, updated: 0, error: 'Tasks sheet not found' };
    }
    
    const data = tasksSheet.getDataRange().getValues();
    if (data.length <= 1) {
      logDebug_('INFO', 'autoAssignTaskIds_EMPTY', 'ℹ️ No tasks in sheet');
      return { ok: true, updated: 0, message: 'No tasks to process' };
    }
    
    const headers = data[0];
    const taskIdCol = headers.indexOf('Task_ID');
    
    if (taskIdCol === -1) {
      logDebug_('ERROR', 'autoAssignTaskIds_NO_COLUMN', '❌ Task_ID column not found');
      return { ok: false, updated: 0, error: 'Task_ID column not found in sheet' };
    }
    
    // STEP 1: Collect ALL existing Task_IDs to prevent duplicates
    const existingIds = new Set();
    for (let i = 1; i < data.length; i++) {
      const currentId = data[i][taskIdCol];
      if (currentId && currentId.toString().trim() !== '') {
        existingIds.add(currentId.toString().trim());
      }
    }
    
    logDebug_('INFO', 'autoAssignTaskIds_EXISTING', `📋 Found ${existingIds.size} existing Task IDs`);
    
    // STEP 2: Generate unique IDs for rows that need them
    let updatedCount = 0;
    const updates = [];
    
    // Check each row for missing Task_ID
    for (let i = 1; i < data.length; i++) {
      const currentId = data[i][taskIdCol];
      
      // If Task_ID is missing, empty, or just whitespace
      if (!currentId || currentId.toString().trim() === '') {
        let newId;
        let attempts = 0;
        const maxAttempts = 100;
        
        // Generate ID and verify it's unique (should always be unique on first try, but just in case)
        do {
          newId = generateId_('TASK');
          attempts++;
          
          if (attempts >= maxAttempts) {
            throw new Error('Failed to generate unique Task_ID after ' + maxAttempts + ' attempts');
          }
        } while (existingIds.has(newId));
        
        // Add to existing IDs set to prevent duplicates in this batch
        existingIds.add(newId);
        
        updates.push({
          row: i + 1, // Sheet rows are 1-indexed
          id: newId
        });
        updatedCount++;
      }
    }
    
    // STEP 3: Apply all updates
    if (updates.length > 0) {
      updates.forEach(update => {
        tasksSheet.getRange(update.row, taskIdCol + 1).setValue(update.id);
      });
      SpreadsheetApp.flush(); // Force immediate write
      
      logDebug_('SUCCESS', 'autoAssignTaskIds_SUCCESS', `✅ Assigned ${updatedCount} unique Task IDs`, {
        updatedCount: updatedCount,
        totalIds: existingIds.size,
        newIds: updates.map(u => u.id)
      });
    } else {
      logDebug_('INFO', 'autoAssignTaskIds_NONE', 'ℹ️ All tasks already have IDs');
    }
    
    return { 
      ok: true, 
      updated: updatedCount,
      message: updatedCount > 0 
        ? `Assigned ${updatedCount} new Task ID(s) - NO DUPLICATES` 
        : 'All tasks already have IDs'
    };
    
  } catch (error) {
    logDebug_('ERROR', 'autoAssignTaskIds_ERROR', '❌ Error auto-assigning Task IDs', {
      error: error.toString(),
      stack: error.stack
    });
    return { ok: false, updated: 0, error: error.toString() };
  }
}

/**
 * ADMIN FUNCTION: Detect and fix any duplicate Task_IDs
 * Run this if you suspect duplicates exist in the sheet
 */
function Admin_Fix_Duplicate_Task_IDs() {
  Logger.log('🔍 Scanning for duplicate Task_IDs...');
  
  try {
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    if (!tasksSheet) {
      Logger.log('❌ Tasks sheet not found');
      return { ok: false, error: 'Tasks sheet not found' };
    }
    
    const data = tasksSheet.getDataRange().getValues();
    if (data.length <= 1) {
      Logger.log('ℹ️ No tasks in sheet');
      return { ok: true, duplicates: 0, fixed: 0 };
    }
    
    const headers = data[0];
    const taskIdCol = headers.indexOf('Task_ID');
    
    if (taskIdCol === -1) {
      Logger.log('❌ Task_ID column not found');
      return { ok: false, error: 'Task_ID column not found' };
    }
    
    // Track IDs we've seen and their row numbers
    const idMap = new Map(); // ID -> [row1, row2, ...]
    const existingIds = new Set();
    
    // Scan all Task_IDs
    for (let i = 1; i < data.length; i++) {
      const id = data[i][taskIdCol];
      if (id && id.toString().trim() !== '') {
        const cleanId = id.toString().trim();
        if (!idMap.has(cleanId)) {
          idMap.set(cleanId, []);
        }
        idMap.get(cleanId).push(i + 1); // Sheet rows are 1-indexed
        existingIds.add(cleanId);
      }
    }
    
    // Find duplicates
    const duplicates = [];
    idMap.forEach((rows, id) => {
      if (rows.length > 1) {
        duplicates.push({ id, rows });
      }
    });
    
    if (duplicates.length === 0) {
      Logger.log('✅ No duplicates found! All Task_IDs are unique.');
      return { ok: true, duplicates: 0, fixed: 0 };
    }
    
    // Log duplicates
    Logger.log(`⚠️ Found ${duplicates.length} duplicate Task_ID(s):`);
    duplicates.forEach(dup => {
      Logger.log(`  - "${dup.id}" appears in rows: ${dup.rows.join(', ')}`);
    });
    
    // Fix duplicates - keep first occurrence, regenerate others
    let fixedCount = 0;
    duplicates.forEach(dup => {
      // Skip first occurrence, fix the rest
      for (let i = 1; i < dup.rows.length; i++) {
        const rowNum = dup.rows[i];
        let newId;
        let attempts = 0;
        
        // Generate unique ID
        do {
          newId = generateId_('TASK');
          attempts++;
          if (attempts > 100) {
            throw new Error('Failed to generate unique ID');
          }
        } while (existingIds.has(newId));
        
        existingIds.add(newId);
        tasksSheet.getRange(rowNum, taskIdCol + 1).setValue(newId);
        fixedCount++;
        
        Logger.log(`  ✓ Row ${rowNum}: Changed "${dup.id}" → "${newId}"`);
      }
    });
    
    SpreadsheetApp.flush();
    
    Logger.log(`✅ Fixed ${fixedCount} duplicate(s)`);
    Logger.log('📋 All Task_IDs are now unique!');
    
    logDebug_('SUCCESS', 'Admin_Fix_Duplicates', '✅ Fixed duplicate Task_IDs', {
      duplicatesFound: duplicates.length,
      idsFixed: fixedCount
    });
    
    return { 
      ok: true, 
      duplicates: duplicates.length, 
      fixed: fixedCount,
      details: duplicates 
    };
    
  } catch (error) {
    Logger.log('❌ Error: ' + error.toString());
    logDebug_('ERROR', 'Admin_Fix_Duplicates', '❌ Error fixing duplicates', {
      error: error.toString()
    });
    return { ok: false, error: error.toString() };
  }
}

/**
 * ADMIN FUNCTION: Manually trigger Task ID auto-assignment
 * Run this from Apps Script editor to assign IDs to tasks missing them
 */
function Admin_Auto_Assign_Task_IDs() {
  Logger.log('🔄 Starting Task ID auto-assignment...');
  
  const result = autoAssignTaskIds_();
  
  if (result.ok) {
    Logger.log(`✅ SUCCESS: ${result.message}`);
    if (result.updated > 0) {
      Logger.log(`📝 Updated ${result.updated} task(s) with new IDs`);
    }
  } else {
    Logger.log(`❌ ERROR: ${result.error}`);
  }
  
  return result;
}

/**
 * ADMIN FUNCTION: Set up automatic hourly Task ID assignment
 * This creates a time-based trigger that runs every hour
 */
function Admin_Setup_Task_ID_Auto_Trigger() {
  try {
    // Delete any existing triggers for this function to avoid duplicates
    const triggers = ScriptApp.getProjectTriggers();
    triggers.forEach(trigger => {
      if (trigger.getHandlerFunction() === 'autoAssignTaskIds_') {
        ScriptApp.deleteTrigger(trigger);
        Logger.log('🗑️ Deleted existing trigger');
      }
    });
    
    // Create new hourly trigger
    ScriptApp.newTrigger('autoAssignTaskIds_')
      .timeBased()
      .everyHours(1)
      .create();
    
    Logger.log('✅ SUCCESS: Auto-assignment trigger created!');
    Logger.log('⏰ Task IDs will be auto-assigned every hour');
    Logger.log('📋 Any new tasks added to the sheet will get IDs automatically');
    
    return { ok: true, message: 'Hourly trigger created successfully' };
    
  } catch (error) {
    Logger.log('❌ ERROR creating trigger: ' + error.toString());
    return { ok: false, error: error.toString() };
  }
}

/**
 * ADMIN FUNCTION: Remove the automatic Task ID assignment trigger
 */
function Admin_Remove_Task_ID_Auto_Trigger() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    let deleted = 0;
    
    triggers.forEach(trigger => {
      if (trigger.getHandlerFunction() === 'autoAssignTaskIds_') {
        ScriptApp.deleteTrigger(trigger);
        deleted++;
      }
    });
    
    if (deleted > 0) {
      Logger.log(`✅ Removed ${deleted} auto-assignment trigger(s)`);
      return { ok: true, message: `Removed ${deleted} trigger(s)` };
    } else {
      Logger.log('ℹ️ No auto-assignment triggers found');
      return { ok: true, message: 'No triggers to remove' };
    }
    
  } catch (error) {
    Logger.log('❌ ERROR removing trigger: ' + error.toString());
    return { ok: false, error: error.toString() };
  }
}

/**
 * Update manual decision for a candidate (PASS/FAIL)
 */
function updateManualDecision_(candidateId, decision, notes) {
  logDebug_('INFO', 'updateManualDecision_START', '📝 Updating manual decision', {
    candidateId: candidateId,
    decision: decision
  });
  
  try {
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (!profileSheet) {
      throw new Error('AI_Candidate_Profiles sheet not found');
    }
    
    const data = profileSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find column indices
    const candidateIdIdx = headers.indexOf('Candidate_ID');
    const manualDecisionIdx = headers.indexOf('Manual_Decision');
    const decisionDateIdx = headers.indexOf('Decision_Date');
    const decisionByIdx = headers.indexOf('Decision_By');
    
    if (manualDecisionIdx === -1 || decisionDateIdx === -1 || decisionByIdx === -1) {
      throw new Error('Manual decision columns not found. Run Admin_Initialize_All_Sheets() first.');
    }
    
    // Find the profile row
    let profileRow = null;
    for (let i = 1; i < data.length; i++) {
      if (data[i][candidateIdIdx] === candidateId) {
        profileRow = i + 1; // Sheet row number (1-indexed)
        break;
      }
    }
    
    if (!profileRow) {
      throw new Error(`Profile not found for Candidate_ID: ${candidateId}`);
    }
    
    // Update the profile
    const timestamp = nowIso_();
    profileSheet.getRange(profileRow, manualDecisionIdx + 1).setValue(decision); // PASS or FAIL
    profileSheet.getRange(profileRow, decisionDateIdx + 1).setValue(timestamp);
    profileSheet.getRange(profileRow, decisionByIdx + 1).setValue(CONFIG.VA_NAME); // ROSEL
    
    // If PASSED, update Candidate_Master to move them to HIRED
    if (decision === 'PASS') {
      const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
      if (masterSheet) {
        const masterData = masterSheet.getDataRange().getValues();
        const masterHeaders = masterData[0];
        const masterCandidateIdIdx = masterHeaders.indexOf('Candidate_ID');
        const currentStageIdx = masterHeaders.indexOf('Current_Stage');
        const interviewOutcomeIdx = masterHeaders.indexOf('Interview_Outcome');
        
        logDebug_('INFO', 'updateManualDecision_LOOKUP', 'Looking for candidate in master sheet', {
          candidateId: candidateId,
          totalRows: masterData.length - 1
        });
        
        // Find candidate in master sheet
        let found = false;
        for (let i = 1; i < masterData.length; i++) {
          if (masterData[i][masterCandidateIdIdx] === candidateId) {
            const masterRow = i + 1;
            const oldStage = masterData[i][currentStageIdx];
            
            // Move to HIRED stage
            masterSheet.getRange(masterRow, currentStageIdx + 1).setValue('HIRED');
            // Update interview outcome
            if (interviewOutcomeIdx !== -1) {
              masterSheet.getRange(masterRow, interviewOutcomeIdx + 1).setValue('PASSED - Hired');
            }
            
            SpreadsheetApp.flush(); // Force immediate write
            
            logDebug_('SUCCESS', 'updateManualDecision_HIRED', '✅ Moved candidate to HIRED', {
              candidateId: candidateId,
              oldStage: oldStage,
              newStage: 'HIRED',
              row: masterRow
            });
            found = true;
            break;
          }
        }
        
        if (!found) {
          logDebug_('WARN', 'updateManualDecision_NOT_FOUND', '⚠️ Candidate not found in master sheet', {
            candidateId: candidateId
          });
        }
      }
    }
    
    logDebug_('SUCCESS', 'updateManualDecision_COMPLETE', '✅ Manual decision updated', {
      candidateId: candidateId,
      decision: decision,
      decidedBy: CONFIG.VA_NAME
    });
    
    return { ok: true, message: 'Decision updated successfully' };
    
  } catch (error) {
    logDebug_('ERROR', 'updateManualDecision_FATAL', '❌ Failed to update decision', {
      error: error.toString(),
      candidateId: candidateId
    });
    return { ok: false, error: error.toString() };
  }
}

/* -------------------------- DASHBOARD API (POST ACTIONS) -------------------------- */

/**
 * Log an interview from the dashboard
 */
function logInterview_(data) {
  logDebug_('INFO', 'logInterview_START', '🎤 Logging interview', {
    candidateId: data.candidateId,
    outcome: data.outcome
  });
  
  const interviewId = generateId_('INT');
  const timestamp = nowIso_();
  
  try {
    // Write to Interview_Log
    const interviewSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
    if (!interviewSheet) {
      logDebug_('ERROR', 'logInterview_SHEET', '❌ Interview_Log sheet not found');
      throw new Error('Interview_Log sheet not found');
    }
    
    interviewSheet.appendRow([
      interviewId,
      data.candidateId,
      data.interviewDate || timestamp,
      data.interviewType || 'Phone',
      data.durationMinutes || 0,
      data.technicalAssessment || '',
      data.communicationSkills || '',
      data.cultureFit || '',
      data.outcome || '',
      data.notes || '',
      data.nextSteps || '',
      CONFIG.VA_NAME,
      timestamp
    ]);
    
    logDebug_('SUCCESS', 'logInterview_LOG', '✅ Interview logged', { interviewId: interviewId });
    
    // Update Candidate_Master
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const masterData = masterSheet.getDataRange().getValues();
    
    let candidateFound = false;
    for (let i = 1; i < masterData.length; i++) {
      if (masterData[i][0] === data.candidateId) {
        masterSheet.getRange(i + 1, 7).setValue('INTERVIEWED'); // Current_Stage
        masterSheet.getRange(i + 1, 9).setValue(data.interviewDate || timestamp); // Interview_Date
        masterSheet.getRange(i + 1, 17).setValue(data.outcome); // Interview_Outcome
        masterSheet.getRange(i + 1, 18).setValue(data.notes); // Interview_Notes
        masterSheet.getRange(i + 1, 24).setValue(timestamp); // Updated_At
        candidateFound = true;
        logDebug_('SUCCESS', 'logInterview_UPDATE', '✅ Candidate_Master updated', {
          candidateId: data.candidateId,
          newStage: 'INTERVIEWED',
          row: i + 1
        });
        break;
      }
    }
    
    if (!candidateFound) {
      logDebug_('WARN', 'logInterview_UPDATE', '⚠️ Candidate not found in master sheet', {
        candidateId: data.candidateId
      });
    }
    
    logDebug_('SUCCESS', 'logInterview_COMPLETE', '✅ Interview logging complete', {
      interviewId: interviewId,
      candidateId: data.candidateId
    });
    
    return { ok: true, interviewId: interviewId };
    
  } catch (error) {
    logDebug_('ERROR', 'logInterview_FATAL', '❌ Interview logging failed', {
      error: error.toString(),
      data: data
    });
    throw error;
  }
}

/**
 * Analyze work log with AI to extract input/output and productivity insights
 */
function analyzeWorkLog_(description) {
  try {
    const apiKey = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
    
    if (!apiKey) {
      logDebug_('WARN', 'analyzeWorkLog_NO_KEY', '⚠️ OpenAI API key not set - skipping AI analysis');
      return {
        inputTasks: description,
        outputResults: '',
        aiSummary: 'AI analysis disabled (no API key)',
        productivityScore: 5
      };
    }

    // 1. Fetch Active High-Priority Tasks for Context
    let taskContext = "No active high-priority tasks found.";
    try {
      const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
      if (tasksSheet) {
        const data = tasksSheet.getDataRange().getValues();
        const headers = data[0];
        const statusIdx = headers.indexOf('Status');
        const priorityIdx = headers.indexOf('Priority');
        const titleIdx = headers.indexOf('Title');
        
        if (statusIdx > -1 && priorityIdx > -1 && titleIdx > -1) {
          const activeTasks = data.slice(1)
            .filter(row => row[statusIdx] !== 'COMPLETED' && row[priorityIdx] === 'HIGH')
            .map(row => `- ${row[titleIdx]}`)
            .slice(0, 5); // Limit to top 5 to save tokens
            
          if (activeTasks.length > 0) {
            taskContext = activeTasks.join('\n');
          }
        }
      }
    } catch (e) {
      logDebug_('WARN', 'analyzeWorkLog_CONTEXT_FAIL', '⚠️ Failed to fetch task context', { error: e.toString() });
    }
    
    const prompt = `You are the Director of Revenue Operations. Your job is to maximize the ROI of every hour spent by the team. We hold an aggressive standard for output because our goal is to generate revenue (placements, interviews, deals).

CONTEXT - CURRENT HIGH PRIORITY TASKS (The Money Makers):
${taskContext}

WORK LOG FROM TEAM MEMBER:
"${description}"

YOUR MISSION:
1. **ROI Analysis**: Did this work directly contribute to revenue or critical pipeline velocity? Or was it low-value admin?
2. **Gap Detection**: Did they ignore a High Priority task to do something easier?
3. **Manager's Insight**: Give me the bottom line. What do I need to fix? What do I need to praise? What is the next move to make money?

TONE:
- Direct, commercial, and high-performance.
- No corporate fluff ("synergy", "alignment").
- Fair but demanding. If they wasted time, say it. If they crushed it, say it.
- Focus on *outcomes*, not just *activity*.

Respond ONLY with valid JSON in this exact format:
{
  "input": "The core revenue-driving activity identified (or 'Admin' if none)",
  "output": "Specific outcomes achieved (e.g., '3 interviews booked', 'Cleared inbox').", 
  "summary": "Brief, punchy summary of the day's value.",
  "manager_insight": "Strategic advice. E.g., 'She spent 4 hours on email but 0 on calls. Pivot her to phone time tomorrow.' or 'Great velocity on screening, ensure she has enough leads for tomorrow.'",
  "score": 7
}`;

    const response = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'post',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify({
        model: CONFIG.AI.MODEL,
        messages: [{
          role: 'system',
          content: 'You are a Revenue Operations Director. You analyze work logs for commercial impact and high-performance standards. You hate wasted time. Return only valid JSON.'
        }, {
          role: 'user',
          content: prompt
        }],
        temperature: 0.2,
        max_tokens: 350
      }),
      muteHttpExceptions: true
    });
    
    const result = JSON.parse(response.getContentText());
    
    if (result.error) {
      logDebug_('ERROR', 'analyzeWorkLog_API_ERROR', '❌ OpenAI API error', { error: result.error.message });
      return {
        inputTasks: description,
        outputResults: '',
        aiSummary: 'AI analysis failed: ' + result.error.message,
        productivityScore: 5
      };
    }
    
    let content = result.choices[0].message.content.trim();
    
    // Remove markdown code blocks if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    let analysis;
    
    // Try to parse JSON response
    try {
      analysis = JSON.parse(content);
    } catch (e) {
      // If not valid JSON, extract manually
      logDebug_('WARN', 'analyzeWorkLog_PARSE', '⚠️ Non-JSON response, parsing manually', {
        content: content
      });
      return {
        inputTasks: description,
        outputResults: '',
        aiSummary: content.substring(0, 200),
        productivityScore: 5
      };
    }
    
    // CRITICAL: Ensure input and output are strings, not objects
    let inputText = '';
    let outputText = '';
    
    if (analysis.input) {
      if (typeof analysis.input === 'string') {
        inputText = analysis.input;
      } else if (typeof analysis.input === 'object') {
        // If AI returned an object/array, convert to string
        logDebug_('WARN', 'analyzeWorkLog_INPUT_OBJECT', '⚠️ AI returned object for input, converting to string');
        inputText = JSON.stringify(analysis.input);
      }
    }
    
    if (analysis.output) {
      if (typeof analysis.output === 'string') {
        outputText = analysis.output;
      } else if (typeof analysis.output === 'object') {
        // If AI returned an object/array, convert to string
        logDebug_('WARN', 'analyzeWorkLog_OUTPUT_OBJECT', '⚠️ AI returned object for output, converting to string');
        outputText = JSON.stringify(analysis.output);
      }
    }
    
    // Combine summary, operational details, and manager insight for the sheet
    let combinedSummary = (analysis.summary || 'Work completed');
    
    if (analysis.manager_insight) {
      combinedSummary += '\n\n💡 MANAGER INSIGHT:\n' + analysis.manager_insight;
    }
    
    if (outputText) {
      combinedSummary += '\n\n📋 OPERATIONAL DETAILS:\n' + outputText;
    }
    
    return {
      inputTasks: inputText || description,
      outputResults: outputText || '',
      aiSummary: combinedSummary,
      productivityScore: analysis.score || 5
    };
    
  } catch (error) {
    logDebug_('ERROR', 'analyzeWorkLog_FATAL', '❌ Work log analysis failed', {
      error: error.toString()
    });
    return {
      inputTasks: description,
      outputResults: '',
      aiSummary: 'Analysis error: ' + error.toString(),
      productivityScore: 5
    };
  }
}

/**
 * Get recent hours entries for display
 */
function getRecentHours_() {
  try {
    const hoursSheet = sheet_(CONFIG.SHEETS.HOURS);
    if (!hoursSheet) {
      return { ok: false, error: 'VA_Hours_Log sheet not found' };
    }
    
    const data = hoursSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Get last 10 entries (most recent)
    const entries = [];
    for (let i = Math.max(1, data.length - 10); i < data.length; i++) {
      const row = data[i];
      entries.push({
        entryId: row[0],
        date: row[1],
        hours: row[2],
        tasks: row[3], // Original task description from worker
        loggedBy: row[4],
        loggedAt: row[5],
        aiSummary: row[6] // AI-generated summary
      });
    }
    
    // Reverse to show most recent first
    entries.reverse();
    
    return { ok: true, entries: entries };
    
  } catch (error) {
    logDebug_('ERROR', 'getRecentHours_FATAL', '❌ Failed to fetch recent hours', {
      error: error.toString()
    });
    return { ok: false, error: error.toString() };
  }
}

/**
 * ADMIN: Reanalyze last N hours entries with updated AI prompt
 * Analyzes original Tasks column and writes summary to AI_Summary column (column G)
 */
function Admin_Reanalyze_Recent_Hours(count = 3) {
  try {
    const hoursSheet = sheet_(CONFIG.SHEETS.HOURS);
    if (!hoursSheet) {
      return { ok: false, error: 'VA_Hours_Log sheet not found' };
    }
    
    const data = hoursSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find the columns
    const tasksIdx = headers.indexOf('Tasks'); // Column D (index 3) - ORIGINAL WORK
    let summaryIdx = headers.indexOf('AI_Summary'); // Column G (index 6) - AI ANALYSIS
    
    if (tasksIdx === -1) {
      return { ok: false, error: 'Tasks column not found. Headers: ' + JSON.stringify(headers) };
    }
    
    // If AI_Summary column doesn't exist, create it
    if (summaryIdx === -1) {
      Logger.log('AI_Summary column not found, adding it as column G');
      hoursSheet.getRange(1, 7).setValue('AI_Summary');
      summaryIdx = 6; // Column G is index 6
    }
    
    // Get last N entries (excluding header)
    const totalRows = data.length - 1;
    const startRow = Math.max(1, totalRows - count + 1);
    const updated = [];
    
    Logger.log(`Processing rows ${startRow} to ${data.length - 1}`);
    
    for (let i = data.length - 1; i >= startRow && i >= 1; i--) {
      const row = data[i];
      const originalTasks = row[tasksIdx]; // What ROSEL actually wrote
      
      if (!originalTasks || originalTasks.toString().trim() === '') {
        Logger.log(`Skipping row ${i + 1} - no tasks data`);
        continue;
      }
      
      Logger.log(`Analyzing row ${i + 1}: ${originalTasks.toString().substring(0, 50)}...`);
      
      // Analyze what she wrote and generate team-perspective summary
      const analysis = analyzeWorkLog_(originalTasks.toString());
      
      // Write AI summary to column G, KEEP original in column D
      hoursSheet.getRange(i + 1, summaryIdx + 1).setValue(analysis.aiSummary);
      
      SpreadsheetApp.flush();
      
      Logger.log(`Row ${i + 1} - Original: "${originalTasks.toString().substring(0, 50)}" -> AI: "${analysis.aiSummary.substring(0, 50)}"`);
      
      updated.push({
        row: i + 1,
        date: row[1],
        originalTasks: originalTasks.toString(),
        aiSummary: analysis.aiSummary
      });
      
      // Delay to avoid rate limiting
      Utilities.sleep(1000);
    }
    
    Logger.log(`Reanalyzed ${updated.length} hours entries`);
    
    return { 
      ok: true, 
      message: `Reanalyzed ${updated.length} hours entries`,
      updated: updated
    };
    
  } catch (error) {
    Logger.log('ERROR: ' + error.toString());
    return { ok: false, error: error.toString() };
  }
}

/**
 * Refine an existing task based on manager feedback
 */
function refineExistingTask_(taskId, feedback) {
  try {
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    const data = tasksSheet.getDataRange().getValues();
    const headers = data[0];
    const idIdx = headers.indexOf('Task_ID');
    const titleIdx = headers.indexOf('Title');
    const descIdx = headers.indexOf('Description');
    
    if (idIdx === -1 || descIdx === -1) {
      return { ok: false, error: 'Task columns not found' };
    }
    
    let rowIndex = -1;
    let currentTitle = '';
    let currentDesc = '';
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][idIdx] === taskId) {
        rowIndex = i + 1;
        currentTitle = data[i][titleIdx];
        currentDesc = data[i][descIdx];
        break;
      }
    }
    
    if (rowIndex === -1) {
      return { ok: false, error: 'Task not found' };
    }
    
    const apiKey = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
    if (!apiKey) return { ok: false, error: 'No API Key' };
    
    const prompt = `You are a Revenue Operations Director. The manager wants to clarify a task for a team member to ensure there is no misunderstanding.

CURRENT TASK:
Title: ${currentTitle}
Description: ${currentDesc}

MANAGER'S FEEDBACK / CLARIFICATION:
"${feedback}"

YOUR MISSION:
Rewrite the task description to incorporate the manager's feedback.
1. Clear up the misunderstanding identified by the manager.
2. Add necessary context or "compounding information".
3. Keep the tone professional, directive, and high-performance.
4. Do not lose the original core objective, just refine it.

Return ONLY the new description text.`;

    const response = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'post',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify({
        model: CONFIG.AI.MODEL,
        messages: [{
          role: 'system',
          content: 'You are a Revenue Operations Director. You clarify tasks to ensure high performance.'
        }, {
          role: 'user',
          content: prompt
        }],
        temperature: 0.3,
        max_tokens: 500
      }),
      muteHttpExceptions: true
    });
    
    const result = JSON.parse(response.getContentText());
    if (result.error) return { ok: false, error: result.error.message };
    
    const newDescription = result.choices[0].message.content.trim();
    
    // Update the sheet
    tasksSheet.getRange(rowIndex, descIdx + 1).setValue(newDescription);
    
    return { ok: true, newDescription: newDescription };
    
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

/**
 * Log hours from the dashboard with AI analysis
 */
function logHours_(data) {
  logDebug_('INFO', 'logHours_START', '⏱️ Logging hours', {
    date: data.date,
    hours: data.hours,
    vaName: CONFIG.VA_NAME
  });
  
  const entryId = generateId_('HOURS');
  const timestamp = nowIso_();
  
  try {
    const hoursSheet = sheet_(CONFIG.SHEETS.HOURS);
    if (!hoursSheet) {
      logDebug_('ERROR', 'logHours_SHEET', '❌ VA_Hours_Log sheet not found');
      throw new Error('VA_Hours_Log sheet not found');
    }
    
    // Analyze work description with AI and use the summary as the Tasks field
    const description = data.tasks || '';
    const analysis = analyzeWorkLog_(description);
    
    hoursSheet.appendRow([
      entryId,
      data.date || Utilities.formatDate(new Date(), CONFIG.TZ, 'yyyy-MM-dd'),
      data.hours || 0,
      description, // ORIGINAL task description from worker
      CONFIG.VA_NAME,
      timestamp,
      analysis.aiSummary // AI-generated summary in column G
    ]);
    
    logDebug_('SUCCESS', 'logHours_COMPLETE', '✅ Hours logged successfully', {
      entryId: entryId,
      hours: data.hours,
      date: data.date,
      productivityScore: analysis.productivityScore
    });
    
    // Send Daily Synopsis Email
    sendDailySynopsis_(data, analysis);
    
    return { 
      ok: true, 
      entryId: entryId,
      analysis: {
        summary: analysis.aiSummary,
        score: analysis.productivityScore
      }
    };
    
  } catch (error) {
    logDebug_('ERROR', 'logHours_FATAL', '❌ Hours logging failed', {
      error: error.toString(),
      data: data
    });
    throw error;
  }
}

/**
 * Send daily synopsis email to manager
 */
function sendDailySynopsis_(data, analysis) {
  try {
    // Use script property or fallback to embedded email
    const managerEmail = PropertiesService.getScriptProperties().getProperty('MANAGER_EMAIL') || 'h2sbackend@gmail.com';
    
    if (!managerEmail) {
      logDebug_('WARN', 'sendDailySynopsis_NO_EMAIL', '⚠️ MANAGER_EMAIL not set - skipping email report');
      return;
    }
    
    const subject = `Daily Work Synopsis - ${data.date} - ${CONFIG.VA_NAME}`;
    
    // Format the email body
    const body = `
      <h2>Daily Work Synopsis</h2>
      <p><strong>Date:</strong> ${data.date}</p>
      <p><strong>Hours:</strong> ${data.hours}</p>
      <p><strong>VA:</strong> ${CONFIG.VA_NAME}</p>
      <hr>
      
      <h3>💡 Manager's Insight</h3>
      <p style="background-color: #e8f0fe; padding: 10px; border-left: 4px solid #1a73e8;">
        ${(analysis.aiSummary.split('💡 MANAGER INSIGHT:')[1] || '').split('📋 OPERATIONAL DETAILS:')[0].trim() || 'No specific insights today.'}
      </p>
      
      <h3>📋 Operational Details</h3>
      <pre style="font-family: sans-serif; white-space: pre-wrap;">${(analysis.aiSummary.split('📋 OPERATIONAL DETAILS:')[1] || '').trim() || 'See summary below.'}</pre>
      
      <h3>📝 Original Log</h3>
      <p><em>"${data.tasks}"</em></p>
      
      <hr>
      <p style="font-size: 12px; color: #666;">Generated by H2S Dashboard AI Operations Director</p>
    `;
    
    MailApp.sendEmail({
      to: managerEmail,
      subject: subject,
      htmlBody: body
    });
    
    logDebug_('SUCCESS', 'sendDailySynopsis_SENT', '📧 Daily synopsis email sent', { to: managerEmail });
    
  } catch (error) {
    logDebug_('ERROR', 'sendDailySynopsis_ERROR', '❌ Failed to send synopsis email', { error: error.toString() });
  }
}

/**
 * ADMIN FUNCTION: Set the manager's email for daily reports
 * Run this to permanently save the email in script properties
 */
function Admin_Set_Manager_Email(email) {
  // If no argument provided, default to the backend email
  const targetEmail = email || 'h2sbackend@gmail.com';
  
  if (!targetEmail || !targetEmail.includes('@')) {
    Logger.log('❌ Invalid email address');
    return 'Invalid email';
  }
  
  PropertiesService.getScriptProperties().setProperty('MANAGER_EMAIL', targetEmail);
  Logger.log(`✅ Manager email set to: ${targetEmail}`);
  return `Manager email set to: ${targetEmail}`;
}

/**
 * SETUP FUNCTION: One-click setup for manager email
 * Run this function from the editor to configure the email
 */
function SETUP_Manager_Email() {
  return Admin_Set_Manager_Email('h2sbackend@gmail.com');
}

/**
 * SETUP FUNCTION: One-click Supabase configuration
 * Run this function from the editor to configure all Supabase credentials
 * 
 * This sets up the three required Script Properties:
 * - SUPABASE_URL
 * - SUPABASE_ANON_KEY
 * - SUPABASE_SERVICE_KEY
 */
function SETUP_Supabase_Credentials() {
  const props = PropertiesService.getScriptProperties();
  
  // Supabase credentials
  // IMPORTANT: Do NOT hardcode secrets in public repos.
  // Fill these from a secure source (Apps Script Properties, Vercel envs, or CI secrets)
  const SUPABASE_URL = 'YOUR_SUPABASE_URL';
  const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
  const SUPABASE_SERVICE_KEY = 'YOUR_SUPABASE_SERVICE_KEY';
  
  Logger.log('🔧 Setting up Supabase credentials...');
  
  props.setProperty('SUPABASE_URL', SUPABASE_URL);
  Logger.log('✅ SUPABASE_URL set');
  
  props.setProperty('SUPABASE_ANON_KEY', SUPABASE_ANON_KEY);
  Logger.log('✅ SUPABASE_ANON_KEY set');
  
  props.setProperty('SUPABASE_SERVICE_KEY', SUPABASE_SERVICE_KEY);
  Logger.log('✅ SUPABASE_SERVICE_KEY set');
  
  Logger.log('');
  Logger.log('🎉 All Supabase credentials configured successfully!');
  Logger.log('📍 URL: ' + SUPABASE_URL);
  Logger.log('');
  Logger.log('Next steps:');
  Logger.log('1. Run the setup.sql file in your Supabase SQL Editor to create tables');
  Logger.log('2. Your Google Apps Script can now connect to Supabase database');
  
  return {
    ok: true,
    message: 'Supabase credentials configured',
    url: SUPABASE_URL
  };
}

/**
 * ADMIN FUNCTION: Send a test synopsis email
 */
function Admin_Send_Test_Synopsis() {
  const email = PropertiesService.getScriptProperties().getProperty('MANAGER_EMAIL');
  if (!email) {
    Logger.log('❌ MANAGER_EMAIL not set. Run Admin_Set_Manager_Email("your@email.com") first.');
    return;
  }
  
  Logger.log(`📧 Sending test email to ${email}...`);
  
  sendDailySynopsis_({
    date: new Date().toISOString().split('T')[0],
    hours: 4,
    tasks: "Test log entry"
  }, {
    aiSummary: "Work completed\n\n💡 MANAGER INSIGHT:\nThis is a test insight.\n\n📋 OPERATIONAL DETAILS:\n- Test detail 1\n- Test detail 2"
  });
  
  Logger.log('✅ Test email sent!');
}

/**
 * Update candidate stage
 */
function updateCandidateStage_(data) {
  const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
  const masterData = masterSheet.getDataRange().getValues();
  
  for (let i = 1; i < masterData.length; i++) {
    if (masterData[i][0] === data.candidateId) {
      masterSheet.getRange(i + 1, 7).setValue(data.newStage); // Current_Stage
      masterSheet.getRange(i + 1, 24).setValue(nowIso_()); // Updated_At
      
      if (data.notes) {
        const existingNotes = masterData[i][10] || '';
        const updatedNotes = existingNotes + '\n[' + nowIso_() + '] ' + data.notes;
        masterSheet.getRange(i + 1, 11).setValue(updatedNotes); // Notes_Concerns
      }
      
      return { ok: true, message: 'Stage updated' };
    }
  }
  
  return { ok: false, error: 'Candidate not found' };
}

/* -------------------------- UNIFIED POST HANDLER -------------------------- */

function doPost(e) {
  const startTime = Date.now();
  
  try {
    // Check if this is a webhook (no action parameter) or dashboard request (has action)
    const action = e.parameter.action;
    
    if (!action) {
      // This is a webhook from GHL
      return handleWebhook_(e);
    }
    
    // This is a dashboard action
    const payload = JSON.parse(e.postData.contents);
    
    switch (action) {
      case 'logInterview':
        return jsonResponse_(logInterview_(payload));
        
      case 'logHours':
        return jsonResponse_(logHours_(payload));
        
      case 'updateStage':
        return jsonResponse_(updateCandidateStage_(payload));
        
      default:
        return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
    }
    
  } catch (error) {
    logDebug_('ERROR', 'doPost', error.toString(), e);
    return jsonResponse_({ ok: false, error: error.toString() });
  }
}

function handleWebhook_(e, startTime) {
  // === IMMEDIATE SUCCESS RESPONSE TO PREVENT DUPLICATES ===
  // We'll process in background but respond immediately to GHL
  let payload = {};
  let immediateResponse = null;
  
  try {
    logDebug_('INFO', 'handleWebhook_START', '🌐 GHL Webhook handler initiated', null, { startTime: startTime });
    
    // === STEP 1: Parse incoming payload with MULTIPLE format attempts ===
    try {
      // Try #1: Standard JSON POST body
      if (e.postData && e.postData.contents) {
        logDebug_('INFO', 'handleWebhook_PARSE_ATTEMPT1', 'Attempting JSON parse from postData.contents', { 
          contentType: e.postData.type,
          contentLength: e.postData.length,
          rawSample: e.postData.contents.substring(0, 200)
        });
        payload = JSON.parse(e.postData.contents);
        logDebug_('SUCCESS', 'handleWebhook_PARSE', '✅ JSON parsed from postData.contents', { 
          keyCount: Object.keys(payload).length,
          keys: Object.keys(payload)
        });
      }
      // Try #2: URL parameters (form-encoded)
      else if (e.parameter && Object.keys(e.parameter).length > 0) {
        logDebug_('INFO', 'handleWebhook_PARSE_ATTEMPT2', 'Using URL parameters', { 
          paramKeys: Object.keys(e.parameter),
          paramCount: Object.keys(e.parameter).length
        });
        payload = e.parameter;
        logDebug_('SUCCESS', 'handleWebhook_PARSE', '✅ Payload from URL parameters', { 
          keyCount: Object.keys(payload).length
        });
      }
      // Try #3: Check if GHL wrapped data in a 'data' or 'body' field
      else if (e.postData && e.postData.contents) {
        const parsed = JSON.parse(e.postData.contents);
        if (parsed.data) {
          logDebug_('INFO', 'handleWebhook_PARSE_ATTEMPT3', 'Found nested data field');
          payload = parsed.data;
        } else if (parsed.body) {
          logDebug_('INFO', 'handleWebhook_PARSE_ATTEMPT3', 'Found nested body field');
          payload = parsed.body;
        } else {
          payload = parsed;
        }
        logDebug_('SUCCESS', 'handleWebhook_PARSE', '✅ Payload extracted from nested structure');
      }
      // Try #4: Raw string parsing (sometimes GHL sends form-encoded in body)
      else if (e.postData && e.postData.getDataAsString) {
        logDebug_('INFO', 'handleWebhook_PARSE_ATTEMPT4', 'Attempting getDataAsString');
        const rawString = e.postData.getDataAsString();
        payload = JSON.parse(rawString);
        logDebug_('SUCCESS', 'handleWebhook_PARSE', '✅ Parsed from getDataAsString');
      }
      // Last resort: empty payload
      else {
        logDebug_('WARN', 'handleWebhook_PARSE_FALLBACK', '⚠️ No parseable data found, using empty object', {
          hasPostData: !!e.postData,
          hasParameter: !!e.parameter,
          fullEvent: e
        });
        payload = {};
      }
    } catch (parseError) {
      logDebug_('ERROR', 'handleWebhook_PARSE_ERROR', '❌ All parse attempts failed', {
        error: parseError.toString(),
        rawPostData: e.postData ? e.postData.contents : 'NONE',
        rawParameters: e.parameter || 'NONE'
      });
      // Don't throw - continue with empty payload and log it
      payload = {};
    }
    
    // === STEP 2: SEND IMMEDIATE SUCCESS RESPONSE ===
    // GHL needs quick 200 OK to prevent retries
    immediateResponse = jsonResponse_({
      success: true,
      received: true,
      timestamp: nowIso_(),
      message: 'Webhook received and queued for processing'
    });
    
    logDebug_('SUCCESS', 'handleWebhook_IMMEDIATE_RESPONSE', '✅ Immediate 200 OK sent to GHL to prevent duplicates');
    
    // === STEP 3: Log ALL incoming fields for debugging ===
    logDebug_('INFO', 'handleWebhook_RAW_FIELDS', '📋 Complete webhook payload received', payload);
    
    // === STEP 3.5: Field Discovery - Log every key with its type ===
    const fieldDiscovery = {};
    for (const key in payload) {
      const value = payload[key];
      fieldDiscovery[key] = {
        type: Array.isArray(value) ? 'array' : typeof value,
        value: Array.isArray(value) ? `[${value.length} items]` : 
               typeof value === 'object' ? 'object' : 
               String(value).substring(0, 100)
      };
    }
    logDebug_('INFO', 'handleWebhook_FIELD_DISCOVERY', '🔍 All fields present in payload', {
      fieldCount: Object.keys(payload).length,
      fields: fieldDiscovery
    });
    
    // === STEP 4: DETECT FORM TYPE (Screening vs Interview) ===
    const formType = detectFormType_(payload);
    
    logDebug_('INFO', 'handleWebhook_FORM_TYPE', `📝 Form type detected: ${formType}`, {
      formType: formType,
      hasInterviewFields: hasInterviewFields_(payload),
      hasScreeningFields: hasScreeningFields_(payload)
    });
    
    // === STEP 5: ULTRA-ROBUST FIELD EXTRACTION with priority fallbacks ===
    const formData = formType === 'INTERVIEW' 
      ? extractInterviewFields_(payload) 
      : extractFormFields_(payload);
    
    logDebug_('INFO', 'handleWebhook_EXTRACTION_COMPLETE', '🔄 Field extraction completed', {
      extractedData: formData,
      fieldsFound: Object.keys(formData).filter(k => formData[k] && formData[k] !== '').length,
      fieldsEmpty: Object.keys(formData).filter(k => !formData[k] || formData[k] === '').length
    });
    
    // === STEP 6: Validate REQUIRED fields with detailed tracking ===
    const validationResult = validateRequiredFields_(formData, payload);
    
    if (!validationResult.isValid) {
      logDebug_('ERROR', 'handleWebhook_VALIDATION_FAILED', '❌ Critical fields missing after all fallback attempts', {
        missingFields: validationResult.missingFields,
        attemptedExtractions: validationResult.attemptedFields,
        receivedPayload: payload,
        extractedData: formData
      });
      
      // Still return immediate success to GHL to prevent retries
      // But don't process the data
      return immediateResponse;
    }
    
    logDebug_('SUCCESS', 'handleWebhook_VALIDATION', '✅ All required fields validated', {
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: formData.phone,
      email: formData.email || 'NONE',
      optionalFieldsCount: validationResult.optionalFieldsFound
    });
    
    // === STEP 7: Process the submission (in background after immediate response) ===
    logDebug_('INFO', 'handleWebhook_PROCESS', `⚙️ Starting ${formType} processing`, {
      candidate: `${formData.firstName} ${formData.lastName}`,
      phone: formData.phone,
      formType: formType
    });
    
    const result = formType === 'INTERVIEW' 
      ? processInterviewSubmission_(formData, payload) 
      : processScreeningSubmission_(formData, payload);
    
    // === STEP 8: Auto-generate AI profile for interview submissions ===
    if (formType === 'INTERVIEW' && result && result.candidateId) {
      try {
        logDebug_('INFO', 'handleWebhook_AI_TRIGGER', '🤖 Auto-triggering AI profile generation', {
          candidateId: result.candidateId
        });
        generateAICandidateProfile_(result.candidateId);
      } catch (aiError) {
        logDebug_('ERROR', 'handleWebhook_AI_FAILED', '❌ AI profile generation failed (non-blocking)', {
          candidateId: result.candidateId,
          error: aiError.toString()
        });
        // Don't throw - AI failure shouldn't block the webhook
      }
    }
    
    // === STEP 9: Log final success ===
    const duration = Date.now() - startTime;
    logDebug_('SUCCESS', 'handleWebhook_COMPLETE', '✅ Webhook fully processed', {
      candidateId: result.candidateId,
      duration: duration + 'ms',
      firstName: formData.firstName,
      lastName: formData.lastName
    }, { duration: duration + 'ms' });
    
    // Return the immediate response we prepared earlier
    return immediateResponse;
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logDebug_('ERROR', 'handleWebhook_FATAL', '❌ Fatal webhook processing error', {
      errorMessage: error.toString(),
      errorStack: error.stack,
      payload: payload,
      fullEvent: JSON.stringify(e)
    }, { duration: duration + 'ms', failed: true });
    
    // STILL return success to GHL to prevent duplicate retries
    // The error is logged for our debugging
    return immediateResponse || jsonResponse_({ 
      success: true, 
      received: true,
      note: 'Received with processing error - logged for review'
    });
  }
}

/* -------------------------- FORM TYPE DETECTION -------------------------- */

/**
 * Detect if this is a screening form or interview form
 * PRIORITY: Field detection FIRST (most reliable), then metadata
 */
function detectFormType_(payload) {
  // TIER 1: Field presence detection (MOST RELIABLE - check actual data)
  // Interview form has these unique fields (from CustomField.md and actual GHL payloads)
  const interviewSignals = [
    'Tell me about your hands-on experience',      // ACTUAL GHL question from payload
    'Which types of jobs are you most confident',  // ACTUAL GHL question from payload  
    'Walk me through how you troubleshoot',        // ACTUAL GHL question from payload
    'Are there any types of jobs you\'d prefer to avoid',
    'Do you currently own the required tools to complete standard install jobs',
    'How many jobs per week do you want to take',
    'Are you working another job? How will you balance both',
    'Have you worked 1099 before',
    'VA Notes / Interview Observations',
    'tech_experience',
    'confident_jobs',
    'avoid_jobs',
    'troubleshoot_mindset',
    'own_tools',
    'job_frequency_preference',
    'job_balance_strategy',
    'past_1099_experience',
    'transport_and_phone_check',
    'va_notes'
  ];
  
  // Count how many interview-specific fields are present
  let interviewFieldCount = 0;
  const matchedFields = [];
  for (const key in payload) {
    for (const signal of interviewSignals) {
      if (key.toLowerCase().includes(signal.toLowerCase())) {
        interviewFieldCount++;
        matchedFields.push(key);
        break; // Don't double-count same field
      }
    }
  }
  
  // If 3+ interview fields found, it's definitely an interview form
  if (interviewFieldCount >= 3) {
    logDebug_('INFO', 'detectFormType_', '✅ Detected INTERVIEW via field presence (OVERRIDE metadata)', { 
      interviewFieldCount,
      matchedFields: matchedFields.slice(0, 5), // Show first 5
      totalFields: Object.keys(payload).length
    });
    return 'INTERVIEW';
  }
  
  // TIER 2: Check contact_source or workflow metadata (secondary)
  const contactSource = payload.contact_source || payload.contactSource || '';
  const workflowName = (payload.workflow && payload.workflow.name) ? payload.workflow.name : '';
  
  if (workflowName.toLowerCase().includes('interview')) {
    logDebug_('INFO', 'detectFormType_', 'Detected INTERVIEW via workflow name', { workflowName });
    return 'INTERVIEW';
  }
  if (contactSource.toLowerCase().includes('interview')) {
    logDebug_('INFO', 'detectFormType_', 'Detected INTERVIEW via contact_source', { contactSource });
    return 'INTERVIEW';
  }
  if (workflowName.toLowerCase().includes('screening')) {
    logDebug_('INFO', 'detectFormType_', 'Detected SCREENING via workflow name', { workflowName });
    return 'SCREENING';
  }
  if (contactSource.toLowerCase().includes('screening')) {
    logDebug_('INFO', 'detectFormType_', 'Detected SCREENING via contact_source', { contactSource });
    return 'SCREENING';
  }
  
  // TIER 3: Default to screening if no clear signals
  logDebug_('WARN', 'detectFormType_', '⚠️ Defaulting to SCREENING (no clear interview signals)', { 
    interviewFieldCount,
    contactSource,
    workflowName,
    fieldsChecked: Object.keys(payload).length
  });
  return 'SCREENING';
}

/**
 * Check if payload has interview-specific fields
 */
function hasInterviewFields_(payload) {
  const interviewFields = ['tech_experience', 'confident_jobs', 'troubleshoot_mindset', 'own_tools'];
  for (const key in payload) {
    if (interviewFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

/**
 * Check if payload has screening-specific fields
 */
function hasScreeningFields_(payload) {
  const screeningFields = ['experience_level', 'tools_requirements', 'commute', 'availability'];
  for (const key in payload) {
    if (screeningFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

/**
 * Extract interview form fields (CustomField.md mapping)
 */
function extractInterviewFields_(payload) {
  const extracted = {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    techExperience: '',
    confidentJobs: '',
    avoidJobs: '',
    troubleshootMindset: '',
    ownTools: '',
    jobFrequency: '',
    jobBalance: '',
    past1099: '',
    transportAndPhone: '',
    vaNotes: ''
  };
  
  // Extract name (DIRECT ACCESS for GHL standard fields - most robust!)
  // GHL consistently sends these exact field names, so check them directly first
  extracted.firstName = payload['first_name'] || payload['firstName'] || 
                       findField_(payload, ['first name', 'First_Name', 'FIRST_NAME']) || '';
  extracted.lastName = payload['last_name'] || payload['lastName'] || 
                      findField_(payload, ['last name', 'Last_Name', 'LAST_NAME']) || '';
  
  // Only parse full_name if separate fields not found
  if (!extracted.firstName && !extracted.lastName) {
    const fullName = payload['full_name'] || payload['fullName'] || 
                    findField_(payload, ['name', 'full name']);
    if (fullName) {
      const parts = fullName.trim().split(/\s+/);
      extracted.firstName = parts[0] || '';
      extracted.lastName = parts.slice(1).join(' ') || ''; // Don't fallback to firstName!
    }
  }
  
  // Extract contact (DIRECT ACCESS first - prevents matching "Billing Address - Phone Number")
  extracted.phone = payload['phone'] || payload['phoneNumber'] || payload['phone_number'] || 
                   findField_(payload, ['mobile', 'cell', 'telephone']) || '';
  extracted.email = payload['email'] || payload['emailAddress'] || payload['email_address'] || 
                   findField_(payload, ['e-mail', 'e_mail']) || '';
  
  // Extract interview-specific fields (EXACT GHL question text FIRST - from actual webhook payloads!)
  extracted.techExperience = findField_(payload, [
    'Tell me about your hands-on experience with smart home tech or similar installs.',  // EXACT from GHL
    'Tell me about your hands-on experience with smart home tech or similar installs. Walk me through what you\'ve done--HVAC, electrical, networking, appliances, anything related.',
    'Tell me about your hands-on experience',
    'tech_experience',
    'techExperience',
    'technician_experience'
  ]) || '';
  
  extracted.confidentJobs = findField_(payload, [
    'Which types of jobs are you most confident handling? Why?',  // EXACT from GHL
    'Which types of jobs do you feel most confident tackling on your own? Think about the kinds of installs or tasks where you\'re like, "Yeah, I got this."',
    'Which types of jobs do you feel most confident tackling',
    'Which types of jobs',
    'confident_jobs',
    'confidentJobs',
    'most_confident'
  ]) || '';
  
  extracted.avoidJobs = findField_(payload, [
    'Are there any types of jobs you\'d prefer to avoid? Why?',  // EXACT from GHL
    'Are there any types of jobs you\'d prefer to avoid or feel less confident about?',
    'Are there any types of jobs',
    'avoid_jobs',
    'avoidJobs',
    'prefer_avoid'
  ]) || '';
  
  extracted.troubleshootMindset = findField_(payload, [
    'Walk me through how you troubleshoot a situation where something doesn\'t go as planned.',  // EXACT from GHL
    'Walk me through how you troubleshoot when something isn\'t working. How do you figure out what\'s going on?',
    'Walk me through how you troubleshoot',
    'troubleshoot_mindset',
    'troubleshootMindset',
    'approach_solving'
  ]) || '';
  
  extracted.ownTools = findField_(payload, [
    'Do you currently own the required tools to complete standard install jobs?',  // EXACT from GHL
    'Do you currently own the required tools? (Drills, ladder, fishing tools, basic hand/power tools, multimeter)',
    'Do you currently own the required tools',
    'own_tools',
    'ownTools',
    'have_tools'
  ]) || '';
  
  extracted.jobFrequency = findField_(payload, [
    'How many jobs per week do you want to take?',  // EXACT from GHL
    'How many jobs per week feels doable for you? Would you rather stay busier, or keep it lighter?',
    'How many jobs per week',
    'job_frequency_preference',
    'jobFrequency',
    'how_often'
  ]) || '';
  
  extracted.jobBalance = findField_(payload, [
    'Are you working another job? How will you balance both?',  // EXACT from GHL
    'Are you working another job right now? If so, how are you planning to balance both?',
    'Are you working another job',
    'job_balance_strategy',
    'jobBalance',
    'balance_work'
  ]) || '';
  
  extracted.past1099 = findField_(payload, [
    'Have you worked 1099 before? How do you feel about managing that responsibility?',  // EXACT from GHL
    'Have you worked 1099 before? Any surprises or things you learned about taxes, expenses, or income tracking?',
    'Have you worked 1099 before',
    'past_1099_experience',
    'past1099',
    '1099_contractor'
  ]) || '';
  
  extracted.transportAndPhone = findField_(payload, [
    'Do you have reliable transportation and a smartphone for communication and navigation?',  // EXACT from GHL
    'Do you have reliable transportation and a smartphone? (We use an app to manage jobs and communicate with customers.)',
    'Do you have reliable transportation and a smartphone',
    'Do you have reliable transportation',
    'transport_and_phone_check',
    'transportAndPhone',
    'reliable_transportation'
  ]) || '';
  
  extracted.vaNotes = findField_(payload, [
    'VA Notes / Interview Observations',
    'VA Notes',
    'va_notes',
    'vaNotes',
    'interviewer_notes',
    'notes'
  ]) || '';
  
  return extracted;
}

/**
 * Helper function to find field with multiple variations
 */
function findField_(payload, variations) {
  for (const key in payload) {
    const lowerKey = key.toLowerCase().replace(/[_\s-]/g, '');
    for (const variation of variations) {
      const lowerVariation = variation.toLowerCase().replace(/[_\s-]/g, '');
      if (lowerKey === lowerVariation || lowerKey.includes(lowerVariation)) {
        return extractFieldValue_(payload[key]);
      }
    }
  }
  return null;
}

/**
 * Extract field value with type handling (boolean/array/object conversion)
 */
function extractFieldValue_(value) {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return '';
  }
  
  // Handle boolean → "Yes"/"No"
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  
  // Handle arrays → extract first value
  if (Array.isArray(value)) {
    if (value.length === 0) return '';
    // Recursively extract the first element
    return extractFieldValue_(value[0]);
  }
  
  // Handle objects → check for common GHL patterns
  if (typeof value === 'object') {
    // Pattern 1: {value: "actual value"}
    if (value.value !== undefined) {
      return extractFieldValue_(value.value);
    }
    // Pattern 2: {selected: true/false}
    if (value.selected !== undefined) {
      return value.selected ? 'Yes' : 'No';
    }
    // Pattern 3: {name: "...", value: "..."}
    if (value.name && value.value) {
      return extractFieldValue_(value.value);
    }
    // Pattern 4: Stringify object if no known pattern
    return JSON.stringify(value);
  }
  
  // Handle strings and numbers
  return String(value);
}

/**
 * ULTRA-ROBUST field extraction with extensive fallback patterns
 * Tries EVERY possible variation GoHighLevel might send
 */
function extractFormFields_(payload) {
  logDebug_('INFO', 'extractFields_START', '🔍 Starting comprehensive field extraction');
  
  // Helper function to extract a field with ALL possible variations
  function extractField_(fieldVariations, defaultValue) {
    for (let i = 0; i < fieldVariations.length; i++) {
      const variation = fieldVariations[i];
      const value = payload[variation];
      
      // Check if value exists and is not empty/null/undefined
      if (value !== null && value !== undefined && value !== '') {
        logDebug_('INFO', 'extractField_FOUND', `✅ Found value for variation: ${variation}`, {
          variation: variation,
          value: value,
          type: typeof value
        });
        return String(value).trim();
      }
    }
    
    logDebug_('WARN', 'extractField_NOTFOUND', `⚠️ No value found for field variations`, {
      triedVariations: fieldVariations,
      usingDefault: defaultValue
    });
    
    return defaultValue || '';
  }
  
  // FIRST NAME - All possible variations (ORDERED: most specific first!)
  const firstName = extractField_([
    'first_name',           // GHL standard field - CHECK THIS FIRST!
    'firstName',
    'First_Name',
    'FIRST_NAME',
    'firstname',
    'Firstname',
    'First Name',
    'first',
    'First',
    'contact.firstName',
    'contact.first_name',
    'contact_first_name',
    'contactFirstName',
    'name',                 // Generic fallback only if nothing else found
    'Name'
  ], '');
  
  // LAST NAME - All possible variations (ORDERED: most specific first!)
  const lastName = extractField_([
    'last_name',            // GHL standard field - CHECK THIS FIRST!
    'lastName',
    'Last_Name',
    'LAST_NAME',
    'lastname',
    'Lastname',
    'Last Name',
    'last',
    'Last',
    'surname',
    'Surname',
    'contact.lastName',
    'contact.last_name',
    'contact_last_name',
    'contactLastName'
  ], '');
  
  // PHONE - All possible variations
  const phone = extractField_([
    'phone',
    'Phone',
    'PHONE',
    'phone_number',
    'phoneNumber',
    'Phone Number',
    'Phone_Number',
    'mobile',
    'Mobile',
    'cell',
    'Cell',
    'telephone',
    'Telephone',
    'contact.phone',
    'contact.phoneNumber',
    'contact_phone',
    'contactPhone',
    'primary_phone',
    'primaryPhone'
  ], '');
  
  // EMAIL - All possible variations
  const email = extractField_([
    'email',
    'Email',
    'EMAIL',
    'email_address',
    'emailAddress',
    'Email Address',
    'Email_Address',
    'e-mail',
    'E-mail',
    'contact.email',
    'contact.emailAddress',
    'contact_email',
    'contactEmail',
    'primary_email',
    'primaryEmail'
  ], '');
  
  // NOTES/CONCERNS - All possible variations
  const notesConcerns = extractField_([
    'notesConcerns',
    'notes_concerns',
    'Notes/Concerns',
    'Notes_Concerns',
    'notes',
    'Notes',
    'concerns',
    'Concerns',
    'comments',
    'Comments',
    'additional_info',
    'additionalInfo',
    'Additional Info',
    'remarks',
    'Remarks'
  ], '');
  
  // TOOLS REQUIREMENTS - All possible variations (EXACT GHL field names first!)
  const toolsRequirements = extractField_([
    'Tools requirements met?',              // EXACT from GHL form
    'tools requirements met?',
    'Tools requirements met',
    'tools_requirements_met',
    'toolsRequirements',
    'tools_requirements',
    'Tools Requirements',
    'Tools_Requirements',
    'tools',
    'Tools',
    'has_tools',
    'hasTools',
    'Has Tools',
    'tool_ownership',
    'toolOwnership',
    'Do you have tools',
    'do_you_have_tools',
    'own_tools',
    'ownTools'
  ], 'Not Specified');
  
  // EXPERIENCE LEVEL - All possible variations (EXACT GHL field names first!)
  const experienceLevel = extractField_([
    'Experience ≥ 2 years?',                // EXACT from GHL form (with ≥ symbol)
    'Experience >= 2 years?',               // Fallback without special char
    'experience ≥ 2 years?',
    'experience >= 2 years?',
    'Experience 2 years',
    'experience_2_years',
    'experienceLevel',
    'experience_level',
    'Experience Level',
    'Experience_Level',
    'experience',
    'Experience',
    'skill_level',
    'skillLevel',
    'Skill Level',
    'years_experience',
    'yearsExperience',
    'Years of Experience',
    'expertise',
    'Expertise'
  ], '');
  
  // COMMUTE OK - All possible variations (EXACT GHL field names first!)
  const commuteOK = extractField_([
    'Commute to jobs OK? ',                 // EXACT with trailing space!
    'Commute to jobs OK?',                  // EXACT from GHL form
    'commute to jobs ok? ',
    'commute to jobs ok?',
    'Commute to jobs OK',
    'commute_to_jobs_ok',
    'commuteOK',
    'commute_ok',
    'Commute OK',
    'Commute_OK',
    'commute',
    'Commute',
    'can_commute',
    'canCommute',
    'Can Commute',
    'transportation',
    'Transportation',
    'has_transportation',
    'hasTransportation',
    'reliable_transportation',
    'reliableTransportation'
  ], '');
  
  // WEEKDAY AVAILABILITY - All possible variations (EXACT GHL field names first!)
  const weekdayAvailable = extractField_([
    'Weekday daytime available?',           // EXACT from GHL form
    'weekday daytime available?',
    'Weekday daytime available',
    'weekday_daytime_available',
    'weekdayAvailable',
    'weekday_available',
    'Weekday Available',
    'Weekday_Available',
    'weekday',
    'Weekday',
    'weekday_availability',
    'weekdayAvailability',
    'daytime_available',
    'daytimeAvailable',
    'Daytime Available',
    'monday_friday',
    'mondayFriday',
    'Monday-Friday'
  ], '');
  
  // EVENING/SATURDAY AVAILABILITY - All possible variations (EXACT GHL field names first!)
  const eveningSaturdayAvailable = extractField_([
    'Evenings/Saturdays OK?',               // EXACT from GHL form
    'evenings/saturdays ok?',
    'Evenings/Saturdays OK',
    'evenings_saturdays_ok',
    'eveningSaturdayAvailable',
    'evening_saturday_available',
    'Evening/Saturday Available',
    'Evening_Saturday_Available',
    'evening_weekend',
    'eveningWeekend',
    'Evening Weekend',
    'saturday_available',
    'saturdayAvailable',
    'Saturday Available',
    'weekend_available',
    'weekendAvailable',
    'Weekend Available',
    'after_hours',
    'afterHours',
    'After Hours'
  ], '');
  
  // SCREENING OUTCOME - All possible variations (EXACT GHL field names first!)
  const outcome = extractField_([
    'Outcome',                              // EXACT from GHL form
    'outcome',
    'OUTCOME',
    'screening_outcome',
    'screeningOutcome',
    'Screening Outcome',
    'Screening_Outcome',
    'result',
    'Result',
    'status',
    'Status',
    'decision',
    'Decision',
    'Ready',                                // Possible values from radio
    'Warm Hold',
    'Not a Match Right Now',
    'pass_fail',
    'passFail',
    'Pass/Fail'
  ], '');
  
  const extracted = {
    firstName: firstName,
    lastName: lastName,
    phone: phone,
    email: email,
    notesConcerns: notesConcerns,
    toolsRequirements: toolsRequirements,
    experienceLevel: experienceLevel,
    commuteOK: commuteOK,
    weekdayAvailable: weekdayAvailable,
    eveningSaturdayAvailable: eveningSaturdayAvailable,
    outcome: outcome
  };
  
  logDebug_('SUCCESS', 'extractFields_COMPLETE', '✅ Field extraction complete', {
    fieldsExtracted: extracted,
    nonEmptyCount: Object.keys(extracted).filter(k => extracted[k]).length,
    emptyCount: Object.keys(extracted).filter(k => !extracted[k]).length
  });
  
  return extracted;
}

/**
 * Validate required fields are present and non-empty
 */
function validateRequiredFields_(formData, originalPayload) {
  logDebug_('INFO', 'validateFields_START', '🔍 Validating required fields');
  
  const required = ['firstName', 'lastName', 'phone'];
  const missingFields = [];
  const attemptedFields = {};
  
  required.forEach(field => {
    const value = formData[field];
    attemptedFields[field] = value || 'EMPTY';
    
    if (!value || value === '' || value === null || value === undefined) {
      missingFields.push(field);
      logDebug_('ERROR', 'validateFields_MISSING', `❌ Required field missing: ${field}`, {
        field: field,
        attemptedValue: value,
        originalPayloadKeys: Object.keys(originalPayload)
      });
    }
  });
  
  const isValid = missingFields.length === 0;
  
  // Count optional fields that were found
  const optionalFields = ['email', 'notesConcerns', 'toolsRequirements', 'experienceLevel', 
                          'commuteOK', 'weekdayAvailable', 'eveningSaturdayAvailable', 'outcome'];
  const optionalFieldsFound = optionalFields.filter(f => formData[f] && formData[f] !== '').length;
  
  logDebug_(isValid ? 'SUCCESS' : 'ERROR', 'validateFields_RESULT', 
    isValid ? '✅ Validation passed' : '❌ Validation failed', {
    isValid: isValid,
    missingFields: missingFields,
    requiredFieldsPresent: required.length - missingFields.length,
    optionalFieldsFound: optionalFieldsFound
  });
  
  return {
    isValid: isValid,
    missingFields: missingFields,
    attemptedFields: attemptedFields,
    optionalFieldsFound: optionalFieldsFound
  };
}

/* -------------------------- DEBUG UTILITIES -------------------------- */

/**
 * View recent debug logs - run this from Apps Script editor
 * @param {number} count - Number of recent logs to display (default: 20)
 */
function Admin_View_Recent_Logs(count) {
  const numLogs = count || 20;
  
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found. Run Admin_Initialize_All_Sheets() first.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    if (data.length <= 1) {
      Browser.msgBox('No debug logs found yet.');
      return;
    }
    
    const headers = data[0];
    const logs = data.slice(1).slice(-numLogs); // Get last N logs
    
    let output = '=== RECENT DEBUG LOGS (Last ' + logs.length + ') ===\n\n';
    
    logs.forEach((log, idx) => {
      output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      output += 'LOG #' + (idx + 1) + '\n';
      output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      headers.forEach((header, colIdx) => {
        output += header + ': ' + (log[colIdx] || '(empty)') + '\n';
      });
      output += '\n';
    });
    
    Logger.log(output);
    Browser.msgBox('Debug Logs', output, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error viewing logs: ' + e.toString());
  }
}

/**
 * Clear all debug logs - use with caution
 */
function Admin_Clear_Debug_Logs() {
  const response = Browser.msgBox('Clear Debug Logs', 
    'Are you sure you want to clear all debug logs? This cannot be undone.', 
    Browser.Buttons.YES_NO);
  
  if (response === 'yes') {
    try {
      const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
      if (debugSheet) {
        const lastRow = debugSheet.getLastRow();
        if (lastRow > 1) {
          debugSheet.deleteRows(2, lastRow - 1);
          Browser.msgBox('✅ Debug logs cleared. Header row preserved.');
          logDebug_('INFO', 'ADMIN', 'Debug logs cleared by admin');
        } else {
          Browser.msgBox('No logs to clear.');
        }
      }
    } catch (e) {
      Browser.msgBox('Error: ' + e.toString());
    }
  }
}

/**
 * Get debug statistics
 */
function Admin_Debug_Stats() {
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    if (data.length <= 1) {
      Browser.msgBox('No debug logs yet.');
      return;
    }
    
    const logs = data.slice(1);
    const stats = {
      total: logs.length,
      info: 0,
      success: 0,
      warn: 0,
      error: 0,
      sources: {}
    };
    
    logs.forEach(log => {
      const type = log[1]; // Type column
      const source = log[2]; // Source column
      
      if (type === 'INFO') stats.info++;
      else if (type === 'SUCCESS') stats.success++;
      else if (type === 'WARN') stats.warn++;
      else if (type === 'ERROR') stats.error++;
      
      stats.sources[source] = (stats.sources[source] || 0) + 1;
    });
    
    let output = '=== DEBUG LOG STATISTICS ===\n\n';
    output += 'Total Logs: ' + stats.total + '\n';
    output += '✅ SUCCESS: ' + stats.success + '\n';
    output += 'ℹ️ INFO: ' + stats.info + '\n';
    output += '⚠️ WARN: ' + stats.warn + '\n';
    output += '❌ ERROR: ' + stats.error + '\n\n';
    output += 'Top Sources:\n';
    
    Object.keys(stats.sources)
      .sort((a, b) => stats.sources[b] - stats.sources[a])
      .slice(0, 10)
      .forEach(source => {
        output += '  • ' + source + ': ' + stats.sources[source] + '\n';
      });
    
    Logger.log(output);
    Browser.msgBox('Debug Statistics', output, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error: ' + e.toString());
  }
}

/**
 * View last webhook payloads received from GHL
 * Shows you EXACTLY what GHL is sending
 */
function Admin_View_Recent_Webhooks(count) {
  const numWebhooks = count || 5;
  
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    if (data.length <= 1) {
      Browser.msgBox('No webhooks received yet.');
      return;
    }
    
    // Filter for webhook-related logs
    const webhookLogs = [];
    for (let i = data.length - 1; i >= 1 && webhookLogs.length < numWebhooks; i--) {
      const log = data[i];
      const source = log[2]; // Source column
      
      if (source === 'handleWebhook_RAW_FIELDS' || source === 'handleWebhook_START') {
        webhookLogs.push(log);
      }
    }
    
    if (webhookLogs.length === 0) {
      Browser.msgBox('No webhook logs found yet.');
      return;
    }
    
    let output = '=== RECENT WEBHOOK PAYLOADS ===\n\n';
    output += 'Total Found: ' + webhookLogs.length + '\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    webhookLogs.forEach((log, idx) => {
      output += `WEBHOOK #${idx + 1}\n`;
      output += 'Timestamp: ' + log[0] + '\n';
      output += 'Source: ' + log[2] + '\n';
      output += 'Message: ' + log[3] + '\n';
      output += 'Payload: ' + log[4] + '\n';
      output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    });
    
    Logger.log(output);
    Browser.msgBox('Recent Webhooks', output, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error: ' + e.toString());
  }
}

/**
 * Test webhook processing with sample GHL payloads
 * Use this to test different payload formats before GHL sends real data
 */
function Admin_Test_Webhook_Variations() {
  const testPayloads = [
    {
      name: 'Test 1: Standard camelCase',
      payload: {
        firstName: 'John',
        lastName: 'Doe',
        phone: '5551234567',
        email: 'john@example.com'
      }
    },
    {
      name: 'Test 2: snake_case',
      payload: {
        first_name: 'Jane',
        last_name: 'Smith',
        phone_number: '5559876543',
        email_address: 'jane@example.com'
      }
    },
    {
      name: 'Test 3: Title Case with spaces',
      payload: {
        'First Name': 'Bob',
        'Last Name': 'Johnson',
        'Phone': '5555555555',
        'Email': 'bob@example.com'
      }
    },
    {
      name: 'Test 4: Missing required fields',
      payload: {
        email: 'incomplete@example.com'
      }
    },
    {
      name: 'Test 5: All fields populated',
      payload: {
        firstName: 'Sarah',
        lastName: 'Connor',
        phone: '5551231234',
        email: 'sarah@example.com',
        'Do you have tools': 'Yes',
        'Experience Level': '5 years',
        'Commute OK': 'Yes',
        'Weekday Available': 'Yes',
        'Evening/Saturday Available': 'Yes',
        outcome: 'PASS'
      }
    }
  ];
  
  let output = '=== WEBHOOK VARIATION TEST RESULTS ===\n\n';
  
  testPayloads.forEach(test => {
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += test.name + '\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    
    try {
      const extracted = extractFormFields_(test.payload);
      const validation = validateRequiredFields_(extracted, test.payload);
      
      output += 'EXTRACTED FIELDS:\n';
      Object.keys(extracted).forEach(key => {
        output += `  ${key}: ${extracted[key] || '(empty)'}\n`;
      });
      
      output += '\nVALIDATION:\n';
      output += '  Valid: ' + (validation.isValid ? '✅ YES' : '❌ NO') + '\n';
      if (validation.missingFields.length > 0) {
        output += '  Missing: ' + validation.missingFields.join(', ') + '\n';
      }
      output += '  Optional fields found: ' + validation.optionalFieldsFound + '\n';
      
    } catch (error) {
      output += '❌ ERROR: ' + error.toString() + '\n';
    }
    
    output += '\n';
  });
  
  Logger.log(output);
  Browser.msgBox('Test Results', output, Browser.Buttons.OK);
}

/**
 * View all webhook field variations we're checking for
 * Use this as a reference guide
 */
function Admin_View_Field_Variations() {
  const variations = {
    'First Name': [
      'firstName', 'first_name', 'First Name', 'First_Name', 'FIRST_NAME',
      'firstname', 'Firstname', 'first', 'First', 'name', 'Name',
      'contact.firstName', 'contact.first_name', 'contact_first_name',
      'contactFirstName', 'fullName', 'full_name', 'Full Name'
    ],
    'Last Name': [
      'lastName', 'last_name', 'Last Name', 'Last_Name', 'LAST_NAME',
      'lastname', 'Lastname', 'last', 'Last', 'surname', 'Surname',
      'contact.lastName', 'contact.last_name', 'contact_last_name', 'contactLastName'
    ],
    'Phone': [
      'phone', 'Phone', 'PHONE', 'phone_number', 'phoneNumber', 'Phone Number',
      'Phone_Number', 'mobile', 'Mobile', 'cell', 'Cell', 'telephone', 'Telephone',
      'contact.phone', 'contact.phoneNumber', 'contact_phone', 'contactPhone',
      'primary_phone', 'primaryPhone'
    ],
    'Email': [
      'email', 'Email', 'EMAIL', 'email_address', 'emailAddress', 'Email Address',
      'Email_Address', 'e-mail', 'E-mail', 'contact.email', 'contact.emailAddress',
      'contact_email', 'contactEmail', 'primary_email', 'primaryEmail'
    ]
  };
  
  let output = '=== WEBHOOK FIELD VARIATIONS ===\n\n';
  output += 'We check for these variations in priority order:\n\n';
  
  Object.keys(variations).forEach(field => {
    output += field + ':\n';
    variations[field].forEach((variation, idx) => {
      output += `  ${idx + 1}. "${variation}"\n`;
    });
    output += '\n';
  });
  
  output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
  output += 'NOTE: We try each variation in order until we find a non-empty value.\n';
  output += 'All variations are logged in the Debug sheet for analysis.\n';
  
  Logger.log(output);
  Browser.msgBox('Field Variations Reference', output, Browser.Buttons.OK);
}

/**
 * Analyze actual GHL payload and suggest field variations to add
 * Run this after receiving a webhook to see what we're missing
 */
function Admin_Analyze_Last_Webhook() {
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    
    // Find most recent handleWebhook_RAW_FIELDS log
    let lastWebhookLog = null;
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][2] === 'handleWebhook_RAW_FIELDS') {
        lastWebhookLog = data[i];
        break;
      }
    }
    
    if (!lastWebhookLog) {
      Browser.msgBox('No webhook logs found. Submit a test form from GHL first.');
      return;
    }
    
    // Parse the payload
    let payload;
    try {
      payload = JSON.parse(lastWebhookLog[4]); // Payload column
      if (payload.payloadValues) {
        payload = payload.payloadValues;
      }
    } catch (e) {
      Browser.msgBox('Could not parse webhook payload: ' + e.toString());
      return;
    }
    
    const allKeys = Object.keys(payload);
    
    // Compare against what we're checking for
    const ourVariations = {
      firstName: ['firstName', 'first_name', 'First Name', 'First_Name', 'FIRST_NAME', 'firstname', 'Firstname', 'first', 'First', 'name', 'Name'],
      lastName: ['lastName', 'last_name', 'Last Name', 'Last_Name', 'LAST_NAME', 'lastname', 'Lastname', 'last', 'Last', 'surname', 'Surname'],
      phone: ['phone', 'Phone', 'PHONE', 'phone_number', 'phoneNumber', 'Phone Number', 'Phone_Number', 'mobile', 'Mobile', 'cell', 'Cell'],
      email: ['email', 'Email', 'EMAIL', 'email_address', 'emailAddress', 'Email Address', 'Email_Address', 'e-mail', 'E-mail']
    };
    
    let output = '=== WEBHOOK PAYLOAD ANALYSIS ===\n\n';
    output += 'Timestamp: ' + lastWebhookLog[0] + '\n\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += 'FIELDS RECEIVED FROM GHL:\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    allKeys.forEach(key => {
      const value = payload[key];
      const valueStr = String(value).substring(0, 50) + (String(value).length > 50 ? '...' : '');
      output += `"${key}" = ${valueStr}\n`;
    });
    
    output += '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += 'FIELD MATCHING ANALYSIS:\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    // Check which of our variations matched
    Object.keys(ourVariations).forEach(field => {
      const matched = ourVariations[field].filter(v => allKeys.includes(v));
      const unmatched = allKeys.filter(k => !ourVariations[field].includes(k));
      
      if (matched.length > 0) {
        output += `✅ ${field}: MATCHED "${matched[0]}"\n`;
      } else {
        output += `❌ ${field}: NO MATCH FOUND\n`;
      }
    });
    
    output += '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += 'UNMAPPED FIELDS (Might need to add):\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    const allOurVariations = Object.values(ourVariations).flat();
    const unmapped = allKeys.filter(k => !allOurVariations.includes(k));
    
    if (unmapped.length > 0) {
      unmapped.forEach(key => {
        output += `⚠️ "${key}" (value: ${String(payload[key]).substring(0, 30)}...)\n`;
      });
      output += '\n💡 TIP: Add these to extractFormFields_() if they contain important data.\n';
    } else {
      output += '✅ All fields are already covered!\n';
    }
    
    Logger.log(output);
    Browser.msgBox('Webhook Analysis', output, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error: ' + e.toString());
    Logger.log('Error in Admin_Analyze_Last_Webhook: ' + e.toString());
  }
}

/**
 * Quick health check - shows last 3 webhooks with success/fail status
 */
function Admin_Webhook_Health_Check() {
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    
    // Find last 3 webhook completions
    const webhooks = [];
    for (let i = data.length - 1; i >= 1 && webhooks.length < 3; i--) {
      const source = data[i][2];
      if (source === 'handleWebhook_COMPLETE' || source === 'handleWebhook_VALIDATION_FAILED' || source === 'handleWebhook_FATAL') {
        webhooks.push(data[i]);
      }
    }
    
    if (webhooks.length === 0) {
      Browser.msgBox('No webhook activity found yet.');
      return;
    }
    
    let output = '=== WEBHOOK HEALTH CHECK ===\n\n';
    output += 'Last ' + webhooks.length + ' webhook(s):\n\n';
    
    webhooks.forEach((log, idx) => {
      const timestamp = log[0];
      const type = log[1];
      const source = log[2];
      const message = log[3];
      
      let status = '❓';
      if (source === 'handleWebhook_COMPLETE') status = '✅';
      else if (source === 'handleWebhook_VALIDATION_FAILED') status = '⚠️';
      else if (source === 'handleWebhook_FATAL') status = '❌';
      
      output += `${status} Webhook #${idx + 1}\n`;
      output += `   Time: ${timestamp}\n`;
      output += `   Status: ${source}\n`;
      output += `   Details: ${message}\n\n`;
    });
    
    // Calculate success rate
    const successCount = webhooks.filter(w => w[2] === 'handleWebhook_COMPLETE').length;
    const successRate = Math.round((successCount / webhooks.length) * 100);
    
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += `Success Rate: ${successRate}% (${successCount}/${webhooks.length})\n`;
    
    if (successRate === 100) {
      output += '✅ All webhooks processing successfully!\n';
    } else if (successRate >= 50) {
      output += '⚠️ Some webhooks failing - check Debug sheet for details.\n';
    } else {
      output += '❌ Most webhooks failing - urgent attention needed!\n';
    }
    
    Logger.log(output);
    Browser.msgBox('Webhook Health', output, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error: ' + e.toString());
  }
}

/* -------------------------- MANUAL TESTING UTILITIES -------------------------- */

/**
 * REPLAY TEST PAYLOADS - Manual webhook testing without GHL
 * 
 * HOW TO USE:
 * 1. Go to Debug sheet
 * 2. Find a webhook log row (look for handleWebhook_RAW_FIELDS source)
 * 3. Change column B (Type) from "INFO" to "TEST"
 * 4. Run this function
 * 5. It will extract the payload from column E and replay it through the full webhook flow
 * 6. Check results in sheets + new debug logs with "REPLAY_TEST" source
 * 7. The "TEST" marker will be cleared after processing
 */
function Admin_Replay_Test_Payloads() {
  try {
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet) {
      Browser.msgBox('Raw_Payloads sheet not found. Run Admin_Initialize_All_Sheets() first.');
      return;
    }
    
    const data = payloadSheet.getDataRange().getValues();
    if (data.length <= 1) {
      Browser.msgBox('No payloads found yet. Submit a form to generate payloads.');
      return;
    }
    
    // Column structure: Payload_ID, Timestamp, Form_Type, Candidate_Name, Raw_JSON
    // Find rows marked with "TEST" in Form_Type column (user can manually mark rows)
    const payloadList = [];
    for (let i = 1; i < data.length; i++) {
      const payloadId = data[i][0];      // Column A: Payload_ID
      const timestamp = data[i][1];       // Column B: Timestamp
      const formType = data[i][2];        // Column C: Form_Type (or "TEST")
      const candidateName = data[i][3];   // Column D: Candidate_Name
      
      payloadList.push(`${i}. [${formType}] ${candidateName} - ${timestamp} (ID: ${payloadId})`);
    }
    
    const selection = Browser.inputBox(
      'Replay Test Payload',
      'Enter payload number to replay (or comma-separated for multiple):\n\n' + payloadList.slice(0, 10).join('\n') + (payloadList.length > 10 ? '\n... and ' + (payloadList.length - 10) + ' more' : ''),
      Browser.Buttons.OK_CANCEL
    );
    
    if (selection === 'cancel') return;
    
    const selectedIndexes = selection.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n) && n >= 1 && n < data.length);
    
    if (selectedIndexes.length === 0) {
      Browser.msgBox('No valid selection. Please enter valid payload numbers.');
      return;
    }
    
    const testRows = selectedIndexes.map(idx => ({
      row: idx + 1,
      payloadId: data[idx][0],       // Column A: Payload_ID
      timestamp: data[idx][1],        // Column B: Timestamp
      formType: data[idx][2],         // Column C: Form_Type
      candidateName: data[idx][3],    // Column D: Candidate_Name
      rawJson: data[idx][4]           // Column E: Raw_JSON
    }));
    
    if (testRows.length === 0) {
      Browser.msgBox('No test payloads found.\n\nTo mark a payload for testing:\n1. Find a webhook log in Debug sheet\n2. Change column B from "INFO" to "TEST"\n3. Run this function again');
      return;
    }
    
    logDebug_('INFO', 'REPLAY_TEST_START', `🧪 Starting replay of ${testRows.length} test payload(s)`);
    
    let output = '=== REPLAYING TEST PAYLOADS ===\n\n';
    output += `Found ${testRows.length} payload(s) marked for testing\n\n`;
    
    const results = [];
    
    testRows.forEach((testRow, idx) => {
      output += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      output += `TEST #${idx + 1} - ${testRow.payloadId}\n`;
      output += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      output += `Timestamp: ${testRow.timestamp}\n`;
      output += `Form Type: ${testRow.formType}\n`;
      output += `Candidate: ${testRow.candidateName}\n\n`;
      
      try {
        // Parse the payload from Raw_JSON column
        let payload;
        try {
          payload = JSON.parse(testRow.rawJson);
          
          logDebug_('INFO', 'REPLAY_TEST_PARSE', `🧪 Parsed test payload #${idx + 1}`, {
            payloadId: testRow.payloadId,
            formType: testRow.formType,
            payloadKeys: Object.keys(payload)
          });
          
        } catch (parseError) {
          output += `❌ FAILED: Could not parse payload JSON\n`;
          output += `Error: ${parseError.toString()}\n\n`;
          logDebug_('ERROR', 'REPLAY_TEST_PARSE', `❌ Failed to parse test payload #${idx + 1}`, {
            error: parseError.toString(),
            payloadId: testRow.payloadId
          });
          
          results.push({ payloadId: testRow.payloadId, status: 'PARSE_FAILED', error: parseError.toString() });
          return;
        }
        
        // Detect form type (in case it was marked as TEST)
        const detectedFormType = detectFormType_(payload);
        output += `Detected Form Type: ${detectedFormType}\n`;
        
        // Run through field extraction based on detected form type
        const formData = detectedFormType === 'INTERVIEW' 
          ? extractInterviewFields_(payload) 
          : extractFormFields_(payload);
        
        logDebug_('INFO', 'REPLAY_TEST_EXTRACT', `🧪 Extracted fields from test payload #${idx + 1}`, {
          formData: formData,
          fieldsFound: Object.keys(formData).filter(k => formData[k] && formData[k] !== '').length
        });
        
        // Run validation
        const validationResult = validateRequiredFields_(formData, payload);
        
        if (!validationResult.isValid) {
          output += `⚠️ VALIDATION FAILED\n`;
          output += `Missing: ${validationResult.missingFields.join(', ')}\n\n`;
          
          logDebug_('WARN', 'REPLAY_TEST_VALIDATION', `⚠️ Test payload #${idx + 1} failed validation`, {
            missingFields: validationResult.missingFields,
            extractedData: formData
          });
          
          results.push({ 
            payloadId: testRow.payloadId, 
            status: 'VALIDATION_FAILED', 
            missingFields: validationResult.missingFields 
          });
          
        } else {
          // Run full processing based on detected form type
          output += `✅ VALIDATION PASSED\n`;
          output += `Processing ${detectedFormType} submission...\n`;
          
          const processResult = detectedFormType === 'INTERVIEW'
            ? processInterviewSubmission_(formData, payload)
            : processScreeningSubmission_(formData, payload);
          
          output += `✅ SUCCESS!\n`;
          output += `Candidate ID: ${processResult.candidateId}\n`;
          if (detectedFormType === 'INTERVIEW') {
            output += `Match Type: ${processResult.matchType || 'UNKNOWN'}\n`;
            output += `Matched Existing: ${processResult.matched ? 'Yes' : 'No (new candidate)'}\n\n`;
          } else {
            output += `Duplicate: ${processResult.isDuplicate ? 'Yes (existing ID)' : 'No (new record)'}\n\n`;
          }
          
          logDebug_('SUCCESS', 'REPLAY_TEST_COMPLETE', `✅ Test payload #${idx + 1} processed successfully`, {
            candidateId: processResult.candidateId,
            isDuplicate: processResult.isDuplicate,
            firstName: formData.firstName,
            lastName: formData.lastName
          });
          
          results.push({
            payloadId: testRow.payloadId,
            status: 'SUCCESS',
            candidateId: processResult.candidateId,
            isDuplicate: processResult.isDuplicate
          });
        }
        
      } catch (error) {
        output += `❌ PROCESSING ERROR\n`;
        output += `Error: ${error.toString()}\n\n`;
        
        logDebug_('ERROR', 'REPLAY_TEST_ERROR', `❌ Test payload #${idx + 1} processing error`, {
          error: error.toString(),
          stack: error.stack,
          payloadId: testRow.payloadId
        });
        
        results.push({ payloadId: testRow.payloadId, status: 'ERROR', error: error.toString() });
      }
    });
    
    // Summary
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    output += 'SUMMARY\n';
    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    
    const successCount = results.filter(r => r.status === 'SUCCESS').length;
    const validationFailCount = results.filter(r => r.status === 'VALIDATION_FAILED').length;
    const errorCount = results.filter(r => r.status === 'ERROR' || r.status === 'PARSE_FAILED').length;
    
    output += `✅ Successful: ${successCount}\n`;
    output += `⚠️ Validation Failed: ${validationFailCount}\n`;
    output += `❌ Errors: ${errorCount}\n`;
    output += `Total: ${results.length}\n\n`;
    output += `All TEST markers have been cleared.\n`;
    output += `Check Debug sheet for detailed logs (REPLAY_TEST_* sources).\n`;
    
    logDebug_('SUCCESS', 'REPLAY_TEST_SUMMARY', `🧪 Replay testing complete`, {
      totalTests: results.length,
      successful: successCount,
      validationFailed: validationFailCount,
      errors: errorCount,
      results: results
    });
    
    Logger.log(output);
    Browser.msgBox('Replay Test Results', output, Browser.Buttons.OK);
    
  } catch (e) {
    const error = 'Fatal error in replay testing: ' + e.toString();
    Logger.log(error);
    Browser.msgBox('Error', error, Browser.Buttons.OK);
    logDebug_('ERROR', 'REPLAY_TEST_FATAL', '❌ Fatal error in replay testing', {
      error: e.toString(),
      stack: e.stack
    });
  }
}

/**
 * Quick helper - Mark the most recent webhook for testing
 * Automatically finds the last webhook and marks it as TEST
 */
function Admin_Mark_Last_Webhook_For_Test() {
  try {
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Browser.msgBox('Debug sheet not found.');
      return;
    }
    
    const data = debugSheet.getDataRange().getValues();
    
    // Find most recent handleWebhook_RAW_FIELDS log
    let lastWebhookRow = -1;
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][2] === 'handleWebhook_RAW_FIELDS') {
        lastWebhookRow = i + 1; // 1-indexed
        break;
      }
    }
    
    if (lastWebhookRow === -1) {
      Browser.msgBox('No webhook logs found yet.');
      return;
    }
    
    // Mark it as TEST
    debugSheet.getRange(lastWebhookRow, 2).setValue('TEST');
    
    const timestamp = data[lastWebhookRow - 1][0];
    const message = `✅ Marked for testing!\n\nRow: ${lastWebhookRow}\nTimestamp: ${timestamp}\n\nNow run Admin_Replay_Test_Payloads() to test it.`;
    
    Logger.log(message);
    Browser.msgBox('Webhook Marked', message, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error: ' + e.toString());
  }
}

/* -------------------------- AI CANDIDATE PROFILING SYSTEM -------------------------- */

/**
 * Set OpenAI API Key - Run this ONCE to configure
 * @param {string} apiKey - Your OpenAI API key (starts with sk-)
 */
function Admin_Set_OpenAI_Key(apiKey) {
  if (!apiKey || !apiKey.startsWith('sk-')) {
    Browser.msgBox('Invalid API Key', 'OpenAI API keys start with "sk-". Please check your key.', Browser.Buttons.OK);
    return;
  }
  
  try {
    PropertiesService.getScriptProperties().setProperty('OPENAI_API_KEY', apiKey);
    
    // Test the key
    const testUrl = 'https://api.openai.com/v1/models';
    const testResponse = UrlFetchApp.fetch(testUrl, {
      method: 'get',
      headers: {
        'Authorization': 'Bearer ' + apiKey
      },
      muteHttpExceptions: true
    });
    
    if (testResponse.getResponseCode() === 200) {
      Browser.msgBox('✅ Success!', 'OpenAI API key saved and validated.\n\nYou can now generate AI candidate profiles.', Browser.Buttons.OK);
      logDebug_('SUCCESS', 'AI_CONFIG', '✅ OpenAI API key configured successfully');
    } else {
      Browser.msgBox('❌ Invalid Key', 'API key was saved but validation failed. Please check your key.\n\nResponse: ' + testResponse.getContentText(), Browser.Buttons.OK);
    }
    
  } catch (e) {
    Browser.msgBox('Error', 'Failed to save API key: ' + e.toString(), Browser.Buttons.OK);
  }
}

/**
 * Get OpenAI API Key from Script Properties
 */
function getOpenAIKey_() {
  const key = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
  if (!key) {
    throw new Error('OpenAI API key not configured. Run Admin_Set_OpenAI_Key() first.');
  }
  return key;
}

/**
 * Build AI prompt for candidate analysis
 */
function buildCandidatePrompt_(candidateData) {
  let prompt = `You are an expert hiring manager for Home2Smart, a smart home service company evaluating service technician candidates.

CANDIDATE INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${candidateData.firstName} ${candidateData.lastName}
Phone: ${candidateData.phone}
Email: ${candidateData.email || 'Not provided'}

SCREENING DATA:
• Experience Level: ${candidateData.experienceLevel || 'Not specified'}
• Tools/Requirements Met: ${candidateData.toolsRequirements || 'Not specified'}
• Commute OK: ${candidateData.commuteOK || 'Unknown'}
• Weekday Availability: ${candidateData.weekdayAvailable || 'Unknown'}
• Evening/Saturday Availability: ${candidateData.eveningSaturdayAvailable || 'Unknown'}
• Screening Outcome: ${candidateData.screeningOutcome || 'Pending'}
• Notes/Concerns: ${candidateData.notesConcerns || 'None'}
`;

  // Add detailed interview responses if available
  if (candidateData.interviewDetails) {
    const details = candidateData.interviewDetails;
    prompt += `
DETAILED INTERVIEW RESPONSES:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Q1: Tell me about your hands-on experience with smart home tech or similar installs.
A: ${details.techExperience || 'No response'}

Q2: Which types of jobs are you most confident handling? Why?
A: ${details.confidentJobs || 'No response'}

Q3: Are there any types of jobs you'd prefer to avoid? Why?
A: ${details.avoidJobs || 'No response'}

Q4: Walk me through how you troubleshoot a situation where something doesn't go as planned.
A: ${details.troubleshootMindset || 'No response'}

Q5: Do you currently own the required tools to complete standard install jobs?
A: ${details.ownTools || 'No response'}

Q6: How many jobs per week do you want to take?
A: ${details.jobFrequency || 'No response'}

Q7: Are you working another job? How will you balance both?
A: ${details.jobBalance || 'No response'}

Q8: Have you worked 1099 before? How do you feel about managing that responsibility?
A: ${details.past1099 || 'No response'}

Q9: Do you have reliable transportation and a smartphone for communication and navigation?
A: ${details.transportAndPhone || 'No response'}

VA NOTES/OBSERVATIONS:
${details.vaNotes || 'None'}
`;
  } else if (candidateData.hasInterview) {
    // Fallback to summary data if detailed responses not available
    prompt += `
INTERVIEW DATA (SUMMARY):
• Interview Status: Completed
• Interview Outcome: ${candidateData.interviewOutcome || 'Unknown'}
• Technical Assessment: ${candidateData.technicalAssessment || 'Not assessed'}
• Interview Notes: ${candidateData.interviewNotes || 'None'}
`;
  } else {
    prompt += `
INTERVIEW DATA:
• Interview Status: Not yet interviewed
`;
  }

  prompt += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TASK: Provide a BRIEF hiring recommendation in this EXACT format. BE CONCISE.

SUMMARY:
[Write 1-2 sentences max - brief candidate overview]

STRENGTHS:
• [Strength 1 - one line max]
• [Strength 2 - one line max]
• [Strength 3 - one line max]

CONCERNS:
• [Concern 1 - one line max, or "None identified"]
• [Concern 2 - one line max, if applicable]
• [Concern 3 - one line max, if applicable]

FIT_SCORE: [Rate 1-10 where 1=Poor Fit, 10=Excellent Fit]

RECOMMENDATION: [Choose ONE: HIRE | MAYBE | PASS]

RATIONALE:
[Write 2 sentences max explaining your recommendation]`;

  return prompt;
}

/**
 * Call OpenAI API to generate candidate profile
 */
function callOpenAI_(prompt) {
  const apiKey = getOpenAIKey_();
  const url = 'https://api.openai.com/v1/chat/completions';
  
  const payload = {
    model: CONFIG.AI.MODEL,
    messages: [
      {
        role: 'system',
        content: 'You are an expert hiring manager with 15+ years of experience evaluating service technicians. You provide clear, actionable hiring recommendations.'
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    max_tokens: CONFIG.AI.MAX_TOKENS,
    temperature: CONFIG.AI.TEMPERATURE
  };
  
  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'Authorization': 'Bearer ' + apiKey
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const responseCode = response.getResponseCode();
  const responseText = response.getContentText();
  
  if (responseCode !== 200) {
    throw new Error('OpenAI API error (' + responseCode + '): ' + responseText);
  }
  
  const result = JSON.parse(responseText);
  return result.choices[0].message.content;
}

/**
 * Parse AI response into structured data
 */
function parseAIResponse_(aiResponse) {
  try {
    const parsed = {
      summary: '',
      strengths: '',
      concerns: '',
      fitScore: 0,
      recommendation: '',
      rationale: '',
      fullAnalysis: aiResponse
    };
    
    // Extract SUMMARY
    const summaryMatch = aiResponse.match(/SUMMARY:\s*\n([\s\S]*?)(?=\n\nSTRENGTHS:|$)/i);
    if (summaryMatch) parsed.summary = summaryMatch[1].trim();
    
    // Extract STRENGTHS
    const strengthsMatch = aiResponse.match(/STRENGTHS:\s*\n([\s\S]*?)(?=\n\nCONCERNS:|$)/i);
    if (strengthsMatch) parsed.strengths = strengthsMatch[1].trim();
    
    // Extract CONCERNS
    const concernsMatch = aiResponse.match(/CONCERNS:\s*\n([\s\S]*?)(?=\n\nFIT_SCORE:|$)/i);
    if (concernsMatch) parsed.concerns = concernsMatch[1].trim();
    
    // Extract FIT_SCORE
    const scoreMatch = aiResponse.match(/FIT_SCORE:\s*(\d+)/i);
    if (scoreMatch) parsed.fitScore = parseInt(scoreMatch[1]);
    
    // Extract RECOMMENDATION
    const recMatch = aiResponse.match(/RECOMMENDATION:\s*(HIRE|MAYBE|PASS)/i);
    if (recMatch) parsed.recommendation = recMatch[1].toUpperCase();
    
    // Extract RATIONALE
    const rationaleMatch = aiResponse.match(/RATIONALE:\s*\n([\s\S]*?)$/i);
    if (rationaleMatch) parsed.rationale = rationaleMatch[1].trim();
    
    return parsed;
    
  } catch (e) {
    logDebug_('ERROR', 'AI_PARSE', '❌ Failed to parse AI response', { error: e.toString(), response: aiResponse });
    return {
      summary: 'Error parsing response',
      strengths: '',
      concerns: 'Failed to parse AI response',
      fitScore: 0,
      recommendation: 'ERROR',
      rationale: '',
      fullAnalysis: aiResponse
    };
  }
}

/**
 * Generate AI profile for a candidate
 * @param {string} candidateId - The candidate ID to analyze
 */
function generateAICandidateProfile_(candidateId) {
  logDebug_('INFO', 'AI_GENERATE_START', '🤖 Starting AI profile generation', { candidateId: candidateId });
  
  try {
    // Get candidate data from Candidate_Master
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const masterData = masterSheet.getDataRange().getValues();
    const masterHeaders = masterData[0];
    
    let candidateRow = null;
    let rowIndex = -1;
    for (let i = 1; i < masterData.length; i++) {
      if (masterData[i][0] === candidateId) {
        candidateRow = masterData[i];
        rowIndex = i;
        break;
      }
    }
    
    if (!candidateRow) {
      throw new Error('Candidate not found: ' + candidateId);
    }
    
    // Get detailed interview responses from Interview_Form_Responses
    const interviewFormSheet = sheet_(CONFIG.SHEETS.INTERVIEW_FORM);
    let interviewDetails = null;
    
    if (interviewFormSheet) {
      const formData = interviewFormSheet.getDataRange().getValues();
      const formHeaders = formData[0];
      
      // Find matching interview by Candidate_ID
      for (let i = 1; i < formData.length; i++) {
        if (formData[i][1] === candidateId) { // Column B is Candidate_ID
          interviewDetails = {
            techExperience: formData[i][5] || '',           // Column F
            confidentJobs: formData[i][6] || '',            // Column G
            avoidJobs: formData[i][7] || '',                // Column H
            troubleshootMindset: formData[i][8] || '',      // Column I
            ownTools: formData[i][9] || '',                 // Column J
            jobFrequency: formData[i][10] || '',            // Column K
            jobBalance: formData[i][11] || '',              // Column L
            past1099: formData[i][12] || '',                // Column M
            transportAndPhone: formData[i][13] || '',       // Column N
            vaNotes: formData[i][14] || ''                  // Column O
          };
          break;
        }
      }
    }
    
    logDebug_('INFO', 'AI_DATA_INTERVIEW', '📋 Interview data collected', { 
      hasInterview: !!interviewDetails,
      candidateId: candidateId
    });
    
    // Build candidate data object
    const candidateData = {
      firstName: candidateRow[1],
      lastName: candidateRow[2],
      phone: candidateRow[3],
      email: candidateRow[4],
      experienceLevel: candidateRow[11],
      toolsRequirements: candidateRow[10],
      commuteOK: candidateRow[12],
      weekdayAvailable: candidateRow[13],
      eveningSaturdayAvailable: candidateRow[14],
      screeningOutcome: candidateRow[15],
      notesConcerns: candidateRow[9],
      hasInterview: !!candidateRow[8], // Interview_Date
      interviewOutcome: candidateRow[16],
      technicalAssessment: candidateRow[18],
      interviewNotes: candidateRow[17],
      // Add detailed interview responses
      interviewDetails: interviewDetails
    };
    
    logDebug_('INFO', 'AI_DATA_COLLECTED', '📋 Candidate data collected', { 
      hasInterviewDetails: !!interviewDetails,
      screeningOutcome: candidateData.screeningOutcome,
      hasInterview: candidateData.hasInterview
    });
    
    // Build prompt with interview details
    const prompt = buildCandidatePrompt_(candidateData);
    
    logDebug_('INFO', 'AI_CALLING', '🌐 Calling OpenAI API', { 
      model: CONFIG.AI.MODEL,
      promptLength: prompt.length
    });
    
    // Call OpenAI
    const aiResponse = callOpenAI_(prompt);
    
    logDebug_('SUCCESS', 'AI_RESPONSE', '✅ AI response received', { 
      responseLength: aiResponse.length,
      preview: aiResponse.substring(0, 100) + '...'
    });
    
    // Parse response
    const parsed = parseAIResponse_(aiResponse);
    
    // Write to AI_Profiles sheet
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (!profileSheet) {
      throw new Error('AI_Candidate_Profiles sheet not found. Run Admin_Initialize_All_Sheets()');
    }
    
    const timestamp = nowIso_();
    
    // Check if profile already exists for this candidate
    const existingData = profileSheet.getDataRange().getValues();
    let existingRowIndex = -1;
    for (let i = 1; i < existingData.length; i++) {
      if (existingData[i][0] === candidateId) {
        existingRowIndex = i + 1; // 1-based index
        break;
      }
    }
    
    if (existingRowIndex > 0) {
      // Update existing profile
      profileSheet.getRange(existingRowIndex, 2).setValue(timestamp);          // Updated timestamp
      profileSheet.getRange(existingRowIndex, 3).setValue(CONFIG.AI.MODEL);
      profileSheet.getRange(existingRowIndex, 4).setValue(parsed.summary);
      profileSheet.getRange(existingRowIndex, 5).setValue(parsed.strengths);
      profileSheet.getRange(existingRowIndex, 6).setValue(parsed.concerns);
      profileSheet.getRange(existingRowIndex, 7).setValue(parsed.fitScore);
      profileSheet.getRange(existingRowIndex, 8).setValue(parsed.recommendation);
      profileSheet.getRange(existingRowIndex, 9).setValue(parsed.fullAnalysis);
      profileSheet.getRange(existingRowIndex, 10).setValue(prompt);
      profileSheet.getRange(existingRowIndex, 11).setValue(''); // Clear error log
      
      logDebug_('SUCCESS', 'AI_PROFILE_UPDATED', '✅ AI profile updated in sheet', {
        candidateId: candidateId,
        rowIndex: existingRowIndex,
        recommendation: parsed.recommendation,
        fitScore: parsed.fitScore
      });
    } else {
      // Create new profile
      profileSheet.appendRow([
        candidateId,
        timestamp,
        CONFIG.AI.MODEL,
        parsed.summary,
        parsed.strengths,
        parsed.concerns,
        parsed.fitScore,
        parsed.recommendation,
        parsed.fullAnalysis,
        prompt,
        '' // Error_Log (empty on success)
      ]);
      
      logDebug_('SUCCESS', 'AI_PROFILE_SAVED', '✅ AI profile saved to sheet', {
        candidateId: candidateId,
        recommendation: parsed.recommendation,
        fitScore: parsed.fitScore
      });
    }
    
    return {
      ok: true,
      candidateId: candidateId,
      profile: parsed,
      timestamp: timestamp
    };
    
  } catch (error) {
    logDebug_('ERROR', 'AI_GENERATE_ERROR', '❌ AI profile generation failed', {
      candidateId: candidateId,
      error: error.toString(),
      stack: error.stack
    });
    
    // Write error to sheet
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (profileSheet) {
      profileSheet.appendRow([
        candidateId,
        nowIso_(),
        CONFIG.AI.MODEL,
        'ERROR',
        '',
        '',
        0,
        'ERROR',
        '',
        '',
        error.toString()
      ]);
    }
    
    throw error;
  }
}

/**
 * ADMIN: Generate AI profile for specific candidate
 */
function Admin_Generate_Profile_For_Candidate() {
  const candidateId = Browser.inputBox('Generate AI Profile', 
    'Enter the Candidate ID (e.g., CAND-1730218425123):', 
    Browser.Buttons.OK_CANCEL);
  
  if (candidateId === 'cancel') return;
  
  if (!candidateId || candidateId.trim() === '') {
    Browser.msgBox('No candidate ID provided.');
    return;
  }
  
  try {
    const result = generateAICandidateProfile_(candidateId.trim());
    
    let message = '✅ AI PROFILE GENERATED!\n\n';
    message += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    message += 'Candidate: ' + candidateId + '\n';
    message += 'Recommendation: ' + result.profile.recommendation + '\n';
    message += 'Fit Score: ' + result.profile.fitScore + '/10\n\n';
    message += 'SUMMARY:\n' + result.profile.summary + '\n\n';
    message += 'Check the AI_Candidate_Profiles sheet for full details.';
    
    Browser.msgBox('Success', message, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error', '❌ Failed to generate profile:\n\n' + e.toString(), Browser.Buttons.OK);
  }
}

/**
 * ADMIN: Generate AI profiles for all INTERVIEWED candidates missing profiles
 * Run this after bulk reprocessing interviews
 */
function Admin_Generate_Profiles_For_Interviewed() {
  Logger.log('🤖 === GENERATING AI PROFILES FOR INTERVIEWED CANDIDATES ===');
  Logger.log('');
  
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    
    if (!profileSheet) {
      Logger.log('❌ AI_Candidate_Profiles sheet not found. Run Admin_Initialize_All_Sheets() first.');
      return;
    }
    
    const masterData = masterSheet.getDataRange().getValues();
    const profileData = profileSheet.getDataRange().getValues();
    
    // Get list of candidates who already have profiles
    const existingProfiles = new Set();
    for (let i = 1; i < profileData.length; i++) {
      existingProfiles.add(profileData[i][0]); // Candidate_ID column
    }
    
    // Find INTERVIEWED candidates without profiles
    const needsProfile = [];
    for (let i = 1; i < masterData.length; i++) {
      const candidateId = masterData[i][0];
      const stage = masterData[i][6]; // Column G: Current_Stage
      
      if (stage === 'INTERVIEWED' && !existingProfiles.has(candidateId)) {
        needsProfile.push({
          id: candidateId,
          name: `${masterData[i][1]} ${masterData[i][2]}`,
          phone: masterData[i][3]
        });
      }
    }
    
    Logger.log(`📊 Found ${needsProfile.length} interviewed candidates without AI profiles`);
    Logger.log('');
    
    if (needsProfile.length === 0) {
      Logger.log('✅ All interviewed candidates already have AI profiles!');
      return;
    }
    
    Logger.log('🚀 Starting AI profile generation...');
    Logger.log('');
    
    const results = {
      success: [],
      failed: []
    };
    
    needsProfile.forEach((candidate, idx) => {
      Logger.log(`[${idx + 1}/${needsProfile.length}] Generating profile for ${candidate.name}...`);
      
      try {
        const result = generateAICandidateProfile_(candidate.id);
        Logger.log(`   ✅ SUCCESS - ${result.profile.recommendation} (${result.profile.fitScore}/10)`);
        results.success.push(candidate.name);
        
        // Wait 2 seconds between API calls to avoid rate limits
        if (idx < needsProfile.length - 1) {
          Utilities.sleep(2000);
        }
      } catch (error) {
        Logger.log(`   ❌ FAILED - ${error.toString()}`);
        results.failed.push({ name: candidate.name, error: error.toString() });
      }
    });
    
    Logger.log('');
    Logger.log('🎉 === AI PROFILE GENERATION COMPLETE ===');
    Logger.log('');
    Logger.log(`✅ Successfully generated: ${results.success.length}`);
    if (results.success.length > 0) {
      results.success.forEach(name => Logger.log(`   - ${name}`));
    }
    Logger.log('');
    
    Logger.log(`❌ Failed: ${results.failed.length}`);
    if (results.failed.length > 0) {
      results.failed.forEach(f => Logger.log(`   - ${f.name}: ${f.error}`));
    }
    Logger.log('');
    
    Logger.log('📊 Check AI_Candidate_Profiles sheet for all generated profiles');
    Logger.log('🌐 Refresh your dashboard to see them in the Candidate Review tab');
    
    return results;
    
  } catch (error) {
    Logger.log('❌ BULK AI GENERATION FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/**
 * ADMIN: Bulk generate profiles for all candidates without profiles
 */
function Admin_Bulk_Generate_Profiles() {
  const confirm = Browser.msgBox('Bulk Generate AI Profiles', 
    'This will generate AI profiles for ALL candidates who don\'t have one.\n\nThis may take several minutes and will consume OpenAI API credits.\n\nContinue?', 
    Browser.Buttons.YES_NO);
  
  if (confirm !== 'yes') return;
  
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const profileSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    
    if (!profileSheet) {
      Browser.msgBox('AI_Candidate_Profiles sheet not found. Run Admin_Initialize_All_Sheets() first.');
      return;
    }
    
    const masterData = masterSheet.getDataRange().getValues();
    const profileData = profileSheet.getDataRange().getValues();
    
    // Get list of candidates who already have profiles
    const existingProfiles = new Set();
    for (let i = 1; i < profileData.length; i++) {
      existingProfiles.add(profileData[i][0]); // Candidate_ID column
    }
    
    // Get candidates without profiles
    const candidatesNeedingProfiles = [];
    for (let i = 1; i < masterData.length; i++) {
      const candidateId = masterData[i][0];
      if (!existingProfiles.has(candidateId)) {
        candidatesNeedingProfiles.push({
          id: candidateId,
          name: masterData[i][1] + ' ' + masterData[i][2]
        });
      }
    }
    
    if (candidatesNeedingProfiles.length === 0) {
      Browser.msgBox('All candidates already have AI profiles!');
      return;
    }
    
    logDebug_('INFO', 'AI_BULK_START', `🤖 Starting bulk profile generation for ${candidatesNeedingProfiles.length} candidates`);
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    candidatesNeedingProfiles.forEach((candidate, idx) => {
      try {
        Logger.log(`Generating profile ${idx + 1}/${candidatesNeedingProfiles.length}: ${candidate.name}`);
        generateAICandidateProfile_(candidate.id);
        successCount++;
        Utilities.sleep(1000); // Rate limiting - 1 second between requests
      } catch (e) {
        errorCount++;
        errors.push(candidate.name + ': ' + e.toString());
      }
    });
    
    let message = `✅ BULK GENERATION COMPLETE\n\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `Total Candidates: ${candidatesNeedingProfiles.length}\n`;
    message += `✅ Success: ${successCount}\n`;
    message += `❌ Errors: ${errorCount}\n\n`;
    
    if (errors.length > 0) {
      message += 'ERRORS:\n' + errors.slice(0, 5).join('\n');
      if (errors.length > 5) message += `\n...and ${errors.length - 5} more`;
    }
    
    logDebug_('SUCCESS', 'AI_BULK_COMPLETE', '✅ Bulk profile generation complete', {
      total: candidatesNeedingProfiles.length,
      success: successCount,
      errors: errorCount
    });
    
    Browser.msgBox('Bulk Generation Complete', message, Browser.Buttons.OK);
    
  } catch (e) {
    Browser.msgBox('Error', 'Bulk generation failed: ' + e.toString(), Browser.Buttons.OK);
  }
}

/* -------------------------- END OF SCRIPT -------------------------- */
// Add at the very end, after Admin_Bulk_Generate_Profiles()

/* -------------------------- REAL PAYLOAD TESTING -------------------------- */

/**
 * TEST WITH REAL SCREENING PAYLOAD
 * This simulates the exact webhook GHL sends for screening form
 */
function TEST_Real_Screening_Payload() {
  Logger.log('🧪 Testing with REAL screening payload from screening.md');
  
  // EXACT payload from your screening.md file
  const realPayload = {
    "Outcome": "Ready",
    "Notes": "correct",
    "Evenings/Saturdays OK?": "Yes",
    "Weekday daytime available?": "Yes",
    "Commute to jobs OK? ": "Yes",
    "Experience ≥ 2 years?": "Yes",
    "Tools requirements met?": "Yes",
    "contact_id": "6KNhoevxgMIUYXaMouMU",
    "first_name": "will ",
    "last_name": "rob",
    "full_name": "will  rob",
    "email": "willrob@test.com",
    "phone": "+18645521141",
    "tags": "",
    "country": "US",
    "timezone": "America/New_York",
    "date_created": "2025-10-30T17:57:51.946Z",
    "contact_source": "h2s screening",
    "full_address": "",
    "contact_type": "lead",
    "location": {
      "name": "Home2Smart",
      "address": "117 king cir ",
      "city": "greenwood",
      "state": "sc",
      "country": "US",
      "postalCode": "29649",
      "fullAddress": "117 king cir , greenwood sc 29649",
      "id": "7Drmpw623JAkrfDKPdjG"
    },
    "workflow": {
      "id": "8c95743c-a1ed-4cfd-9410-02f2f7c38dee",
      "name": "H2S Screening webhook"
    }
  };
  
  // Simulate the exact event object that doPost receives
  const mockEvent = {
    postData: {
      contents: JSON.stringify(realPayload),
      type: 'application/json',
      length: JSON.stringify(realPayload).length
    },
    parameter: {},
    contentLength: JSON.stringify(realPayload).length
  };
  
  Logger.log('📨 Simulating webhook POST with real screening data...');
  
  try {
    // Process through the ACTUAL doPost handler
    const response = doPost(mockEvent);
    const result = JSON.parse(response.getContent());
    
    Logger.log('📊 Response: ' + JSON.stringify(result, null, 2));
    
    let message = '';
    if (result.ok) {
      message = '✅ SCREENING TEST SUCCESSFUL!\n\n';
      message += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      message += `Candidate: will rob\n`;
      message += `Phone: +18645521141\n`;
      message += `Email: willrob@test.com\n`;
      message += `Candidate ID: ${result.candidateId}\n\n`;
      message += 'CHECK THESE SHEETS:\n';
      message += '• Candidate_Master (new row)\n';
      message += '• Screening_Log (history entry)\n';
      message += '• Screening_Form_Responses (raw data)\n';
      message += '• Raw_Payloads (full JSON)\n';
      message += '• Debug (processing logs)\n\n';
      message += 'EXPECTED VALUES:\n';
      message += '• Tools requirements met: Yes\n';
      message += '• Experience ≥ 2 years: Yes\n';
      message += '• Commute OK: Yes\n';
      message += '• Weekday available: Yes\n';
      message += '• Evenings/Saturdays OK: Yes\n';
      message += '• Outcome: Ready\n';
      message += '• Notes: correct';
    } else {
      message = '❌ TEST FAILED\n\n';
      message += 'Error: ' + result.error;
    }
    
    Browser.msgBox('Real Screening Test', message, Browser.Buttons.OK);
    
  } catch (e) {
    Logger.log('❌ Error: ' + e.toString());
    Logger.log(e.stack);
    Browser.msgBox('❌ Test Failed', 'Error: ' + e.toString() + '\n\nCheck View → Logs for details', Browser.Buttons.OK);
  }
}

/**
 * TEST WITH REAL INTERVIEW PAYLOAD
 * This simulates the exact webhook GHL sends for interview form
 */
function TEST_Real_Interview_Payload() {
  Logger.log('🧪 Testing with REAL interview payload from Interview.md');
  
  // EXACT payload from your Interview.md file
  const realPayload = {
    "Tell me about your hands-on experience with smart home tech or similar installs.": "tell me more",
    "Which types of jobs are you most confident handling? Why?": "what happened ",
    "Are there any types of jobs you'd prefer to avoid? Why?": "why not ",
    "Walk me through how you troubleshoot a situation where something doesn't go as planned.": "lets see",
    "Do you currently own the required tools to complete standard install jobs?": "Yes",
    "How many jobs per week do you want to take?": "No",
    "Are you working another job? How will you balance both?": "tell me ",
    "Have you worked 1099 before? How do you feel about managing that responsibility?": "what ",
    "Do you have reliable transportation and a smartphone for communication and navigation?": "Yes, both",
    "VA Notes / Interview Observations": "cool",
    "contact_id": "1nZixQUWKFBPM5MmW3cg",
    "first_name": "rich",
    "last_name": "hudson",
    "full_name": "rich hudson",
    "email": "richhud@test.com",
    "phone": "+18645221414",
    "tags": "",
    "country": "US",
    "timezone": "America/New_York",
    "date_created": "2025-10-30T18:00:15.738Z",
    "contact_source": "tech interview ",
    "full_address": "",
    "contact_type": "lead",
    "location": {
      "name": "Home2Smart",
      "address": "117 king cir ",
      "city": "greenwood",
      "state": "sc",
      "country": "US",
      "postalCode": "29649",
      "fullAddress": "117 king cir , greenwood sc 29649",
      "id": "7Drmpw623JAkrfDKPdjG"
    },
    "workflow": {
      "id": "1db3ebb4-fc87-443a-83cc-f5c8f7bf8909",
      "name": "H2S Interview webhook"
    }
  };
  
  // Simulate the exact event object that doPost receives
  const mockEvent = {
    postData: {
      contents: JSON.stringify(realPayload),
      type: 'application/json',
      length: JSON.stringify(realPayload).length
    },
    parameter: {},
    contentLength: JSON.stringify(realPayload).length
  };
  
  Logger.log('📨 Simulating webhook POST with real interview data...');
  
  try {
    // Process through the ACTUAL doPost handler
    const response = doPost(mockEvent);
    const result = JSON.parse(response.getContent());
    
    Logger.log('📊 Response: ' + JSON.stringify(result, null, 2));
    
    let message = '';
    if (result.ok) {
      message = '✅ INTERVIEW TEST SUCCESSFUL!\n\n';
      message += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      message += `Candidate: rich hudson\n`;
      message += `Phone: +18645221414\n`;
      message += `Email: richhud@test.com\n`;
      message += `Candidate ID: ${result.candidateId}\n`;
      message += `Match Type: ${result.matchType || 'N/A'}\n\n`;
      message += 'CHECK THESE SHEETS:\n';
      message += '• Candidate_Master (UPDATED row if match found)\n';
      message += '• Interview_Log (history entry)\n';
      message += '• Interview_Form_Responses (raw data)\n';
      message += '• Raw_Payloads (full JSON)\n';
      message += '• Debug (matching logs - look for TIER_1/2/3)\n\n';
      message += 'EXPECTED VALUES:\n';
      message += '• Interview_Notes: Formatted Q&A\n';
      message += '• Technical_Assessment: Extracted\n';
      message += '• Current_Stage: INTERVIEWED\n';
      message += '• VA Notes: cool';
    } else {
      message = '❌ TEST FAILED\n\n';
      message += 'Error: ' + result.error;
    }
    
    Browser.msgBox('Real Interview Test', message, Browser.Buttons.OK);
    
  } catch (e) {
    Logger.log('❌ Error: ' + e.toString());
    Logger.log(e.stack);
    Browser.msgBox('❌ Test Failed', 'Error: ' + e.toString() + '\n\nCheck View → Logs for details', Browser.Buttons.OK);
  }
}

/**
 * TEST COMPLETE FLOW - Screening then Interview
 * Tests the natural flow: screening creates candidate, interview updates same candidate
 */
function TEST_Complete_Flow() {
  Logger.log('🧪 Testing COMPLETE FLOW: Screening → Interview');
  
  try {
    // Step 1: Run screening test
    Logger.log('\n📝 STEP 1: Testing screening submission...');
    TEST_Real_Screening_Payload();
    
    // Wait a moment
    Utilities.sleep(2000);
    
    // Step 2: Run interview test (should update the candidate created above)
    Logger.log('\n🎤 STEP 2: Testing interview submission...');
    TEST_Real_Interview_Payload();
    
    Browser.msgBox('✅ Complete Flow Test Done!', 
      'Both tests completed.\n\n' +
      'Check Candidate_Master:\n' +
      '• Should have 2 candidates (will rob & rich hudson)\n' +
      '• Both should show SCREENED or INTERVIEWED stage\n\n' +
      'Check Debug sheet for detailed flow logs.',
      Browser.Buttons.OK);
    
  } catch (e) {
    Logger.log('❌ Flow test error: ' + e.toString());
    Browser.msgBox('❌ Flow Test Failed', e.toString(), Browser.Buttons.OK);
  }
}

/* -------------------------- TASKS SAMPLE DATA -------------------------- */

/**
 * ADMIN: Add sample tasks for testing
 * Run this to populate the Tasks sheet with example data
 */
function Admin_Add_Sample_Tasks() {
  try {
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    
    if (!tasksSheet) {
      Logger.log('❌ Tasks sheet not found. Run Admin_Initialize_All_Sheets() first.');
      return;
    }
    
    const timestamp = nowIso_();
    
    const sampleTasks = [
      [
        generateId_('TASK'),
        'Review screening submissions from Indeed',
        'TEXT',
        'Check all new screening form submissions from this week.\n\nPriority items:\n- Candidates with 2+ years experience\n- Tool ownership confirmed\n- Available for evening/weekend work\n\nAction: Move qualified candidates to interview stage.',
        '',
        'Weekly review of candidate pipeline',
        'PENDING',
        'HIGH',
        'Rosel',
        '2025-11-10',
        'Hiring',
        1,
        timestamp,
        'System',
        '',
        ''
      ],
      [
        generateId_('TASK'),
        'Update hiring SOP document',
        'DOCUMENT',
        '',
        'https://docs.google.com/document/d/1ABC123/edit',
        'Review and update the standard operating procedures for the hiring process',
        'IN_PROGRESS',
        'MEDIUM',
        'Admin',
        '2025-11-15',
        'Training',
        2,
        timestamp,
        'System',
        '',
        ''
      ],
      [
        generateId_('TASK'),
        'Complete onboarding checklist',
        'LINK',
        '',
        'https://example.com/onboarding',
        'Fill out the new technician onboarding form',
        'PENDING',
        'HIGH',
        'New Hires',
        '2025-11-08',
        'Onboarding',
        3,
        timestamp,
        'System',
        '',
        ''
      ],
      [
        generateId_('TASK'),
        'Schedule weekly team sync',
        'TEXT',
        'Schedule and send calendar invites for weekly hiring team sync.\n\nAgenda:\n- Pipeline review\n- Candidate feedback\n- Process improvements\n- Q&A',
        '',
        'Weekly recurring meeting',
        'PENDING',
        'MEDIUM',
        'Rosel',
        '2025-11-07',
        'Meetings',
        4,
        timestamp,
        'System',
        '',
        ''
      ],
      [
        generateId_('TASK'),
        'Generate AI profiles for recent candidates',
        'TEXT',
        'Run AI profile generation for all candidates who completed interviews in the last 7 days.\n\nSteps:\n1. Open Apps Script\n2. Run Admin_Bulk_Generate_Profiles()\n3. Review profiles in Candidate Review tab\n4. Make manual pass/fail decisions',
        '',
        'Monthly AI profile generation task',
        'COMPLETED',
        'LOW',
        'Rosel',
        '2025-11-03',
        'AI Review',
        5,
        timestamp,
        'System',
        timestamp,
        'Rosel'
      ]
    ];
    
    // Check if we already have sample tasks
    const existingData = tasksSheet.getDataRange().getValues();
    if (existingData.length > 1) {
      Logger.log('⚠️ Tasks sheet already has data. Clear it first or add tasks manually.');
      Logger.log(`Current tasks: ${existingData.length - 1}`);
      return;
    }
    
    // Add sample tasks
    const startRow = tasksSheet.getLastRow() + 1;
    tasksSheet.getRange(startRow, 1, sampleTasks.length, sampleTasks[0].length)
      .setValues(sampleTasks);
    
    Logger.log('✅ Successfully added ' + sampleTasks.length + ' sample tasks!');
    Logger.log('📋 Go to Dashboard → Tasks tab to view them');
    
    logDebug_('SUCCESS', 'Admin_Add_Sample_Tasks', '✅ Sample tasks created', {
      count: sampleTasks.length,
      timestamp: timestamp
    });
    
  } catch (error) {
    Logger.log('❌ Error adding sample tasks: ' + error.toString());
    logDebug_('ERROR', 'Admin_Add_Sample_Tasks', '❌ Failed to add sample tasks', {
      error: error.toString(),
      stack: error.stack
    });
  }
}

/* -------------------------- DIAGNOSTIC FUNCTIONS -------------------------- */

/**
 * DIAGNOSTIC: Check recent webhook activity and data flow
 * Run this to diagnose why interview submissions aren't showing up
 */
function DIAGNOSTIC_Check_Webhook_Flow() {
  Logger.log('🔍 === WEBHOOK DIAGNOSTIC REPORT ===');
  Logger.log('');
  
  try {
    // 1. Check Debug logs
    Logger.log('📋 STEP 1: Checking Debug logs for recent webhooks...');
    const debugSheet = sheet_(CONFIG.SHEETS.DEBUG);
    if (!debugSheet) {
      Logger.log('❌ DEBUG SHEET NOT FOUND! Run Admin_Initialize_All_Sheets() first!');
      return;
    }
    
    const debugData = debugSheet.getDataRange().getValues();
    Logger.log(`   Found ${debugData.length - 1} debug log entries`);
    
    // Find recent webhook entries (last 10)
    const webhookLogs = [];
    for (let i = debugData.length - 1; i >= 1 && webhookLogs.length < 10; i--) {
      const row = debugData[i];
      const source = row[2]; // Column C
      if (source && source.toString().includes('Webhook')) {
        webhookLogs.push({
          timestamp: row[0],
          type: row[1],
          source: row[2],
          message: row[3],
          payloadId: row[4]
        });
      }
    }
    
    Logger.log(`   Found ${webhookLogs.length} webhook-related logs:`);
    webhookLogs.forEach((log, idx) => {
      Logger.log(`   ${idx + 1}. [${log.type}] ${log.timestamp}: ${log.message}`);
    });
    Logger.log('');
    
    // 2. Check Raw_Payloads
    Logger.log('📦 STEP 2: Checking Raw_Payloads sheet...');
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet) {
      Logger.log('❌ RAW_PAYLOADS SHEET NOT FOUND!');
    } else {
      const payloadData = payloadSheet.getDataRange().getValues();
      Logger.log(`   Found ${payloadData.length - 1} raw payloads stored`);
      
      if (payloadData.length > 1) {
        Logger.log('   Most recent payloads:');
        for (let i = Math.max(1, payloadData.length - 5); i < payloadData.length; i++) {
          const row = payloadData[i];
          Logger.log(`   - ${row[1]} | ${row[2]} | ${row[3]} | ${row[4]}`);
        }
      }
    }
    Logger.log('');
    
    // 3. Check Interview_Form_Responses
    Logger.log('📝 STEP 3: Checking Interview_Form_Responses sheet...');
    const interviewFormSheet = sheet_(CONFIG.SHEETS.INTERVIEW_FORM);
    if (!interviewFormSheet) {
      Logger.log('❌ INTERVIEW_FORM_RESPONSES SHEET NOT FOUND!');
    } else {
      const formData = interviewFormSheet.getDataRange().getValues();
      Logger.log(`   Found ${formData.length - 1} interview form submissions`);
      
      if (formData.length > 1) {
        Logger.log('   Most recent submissions:');
        for (let i = Math.max(1, formData.length - 5); i < formData.length; i++) {
          const row = formData[i];
          Logger.log(`   - ${row[15]} | ${row[2]} | ${row[3]} | ${row[4]}`); // Timestamp, Name, Phone, Email
        }
      } else {
        Logger.log('   ⚠️ NO INTERVIEW SUBMISSIONS FOUND!');
      }
    }
    Logger.log('');
    
    // 4. Check Interview_Log
    Logger.log('📊 STEP 4: Checking Interview_Log sheet...');
    const interviewLogSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
    if (!interviewLogSheet) {
      Logger.log('❌ INTERVIEW_LOG SHEET NOT FOUND!');
    } else {
      const logData = interviewLogSheet.getDataRange().getValues();
      Logger.log(`   Found ${logData.length - 1} interview log entries`);
      
      if (logData.length > 1) {
        Logger.log('   Most recent interviews:');
        for (let i = Math.max(1, logData.length - 5); i < logData.length; i++) {
          const row = logData[i];
          Logger.log(`   - ${row[4]} | ${row[2]} ${row[3]} | ${row[7]}`); // Date, Name, Outcome
        }
      } else {
        Logger.log('   ⚠️ NO INTERVIEWS LOGGED!');
      }
    }
    Logger.log('');
    
    // 5. Check Candidate_Master
    Logger.log('👥 STEP 5: Checking Candidate_Master sheet...');
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    if (!masterSheet) {
      Logger.log('❌ CANDIDATE_MASTER SHEET NOT FOUND!');
    } else {
      const masterData = masterSheet.getDataRange().getValues();
      Logger.log(`   Found ${masterData.length - 1} candidates`);
      
      // Count by stage
      const stageCounts = { SCREENED: 0, INTERVIEWED: 0, HIRED: 0, REJECTED: 0, OTHER: 0 };
      for (let i = 1; i < masterData.length; i++) {
        const stage = masterData[i][6]; // Column G
        if (stage === 'SCREENED') stageCounts.SCREENED++;
        else if (stage === 'INTERVIEWED') stageCounts.INTERVIEWED++;
        else if (stage === 'HIRED') stageCounts.HIRED++;
        else if (stage === 'REJECTED') stageCounts.REJECTED++;
        else stageCounts.OTHER++;
      }
      
      Logger.log(`   Stage breakdown:`);
      Logger.log(`   - SCREENED: ${stageCounts.SCREENED}`);
      Logger.log(`   - INTERVIEWED: ${stageCounts.INTERVIEWED}`);
      Logger.log(`   - HIRED: ${stageCounts.HIRED}`);
      Logger.log(`   - REJECTED: ${stageCounts.REJECTED}`);
      Logger.log(`   - OTHER: ${stageCounts.OTHER}`);
    }
    Logger.log('');
    
    // 6. Summary and recommendations
    Logger.log('📊 === DIAGNOSTIC SUMMARY ===');
    Logger.log('');
    
    const hasWebhookLogs = webhookLogs.length > 0;
    const hasPayloads = payloadSheet && payloadSheet.getLastRow() > 1;
    const hasFormSubmissions = interviewFormSheet && interviewFormSheet.getLastRow() > 1;
    const hasInterviewLogs = interviewLogSheet && interviewLogSheet.getLastRow() > 1;
    
    if (!hasWebhookLogs) {
      Logger.log('🔴 PROBLEM: No webhook logs found in Debug sheet');
      Logger.log('   → Check if GHL webhook is configured correctly');
      Logger.log('   → Verify webhook URL points to this Apps Script web app');
      Logger.log('   → Test webhook by submitting the GHL form');
    } else if (!hasPayloads) {
      Logger.log('🟡 WARNING: Webhooks received but no payloads stored');
      Logger.log('   → Check if Raw_Payloads sheet exists');
      Logger.log('   → Payload may be empty or malformed');
    } else if (!hasFormSubmissions) {
      Logger.log('🔴 PROBLEM: Payloads received but not processed into Interview_Form_Responses');
      Logger.log('   → Field extraction may be failing');
      Logger.log('   → Check most recent payload in Raw_Payloads sheet');
      Logger.log('   → Verify field names match GHL form');
    } else if (!hasInterviewLogs) {
      Logger.log('🔴 PROBLEM: Form submissions logged but not creating Interview_Log entries');
      Logger.log('   → processInterviewSubmission_() may be failing');
      Logger.log('   → Check Debug logs for errors');
    } else {
      Logger.log('✅ Data flow appears healthy!');
      Logger.log('   - Webhooks are being received');
      Logger.log('   - Payloads are being stored');
      Logger.log('   - Form submissions are logged');
      Logger.log('   - Interviews are being processed');
    }
    
    Logger.log('');
    Logger.log('📌 NEXT STEPS:');
    Logger.log('1. Submit a test interview form from GHL');
    Logger.log('2. Wait 30 seconds, then run this diagnostic again');
    Logger.log('3. Check the Debug sheet for detailed error messages');
    Logger.log('4. Check the Raw_Payloads sheet to see actual webhook data');
    Logger.log('');
    Logger.log('🔧 If you see errors, run: DIAGNOSTIC_Test_Field_Extraction()');
    
  } catch (error) {
    Logger.log('❌ DIAGNOSTIC FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/**
 * DIAGNOSTIC: Test field extraction with the most recent payload
 */
function DIAGNOSTIC_Test_Field_Extraction() {
  Logger.log('🧪 === TESTING FIELD EXTRACTION ===');
  Logger.log('');
  
  try {
    // Get most recent payload
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet || payloadSheet.getLastRow() <= 1) {
      Logger.log('❌ No payloads found. Submit a form first.');
      return;
    }
    
    const lastRow = payloadSheet.getLastRow();
    const payloadData = payloadSheet.getRange(lastRow, 1, 1, 6).getValues()[0];
    const rawJson = payloadData[5];
    
    Logger.log(`📦 Testing with most recent payload:`);
    Logger.log(`   Payload ID: ${payloadData[0]}`);
    Logger.log(`   Timestamp: ${payloadData[1]}`);
    Logger.log(`   Form Type: ${payloadData[2]}`);
    Logger.log(`   Candidate: ${payloadData[3]}`);
    Logger.log('');
    
    // Parse payload
    const payload = JSON.parse(rawJson);
    
    Logger.log('📋 All fields in payload:');
    for (const key in payload) {
      const value = payload[key];
      const valueStr = typeof value === 'object' ? JSON.stringify(value).substring(0, 100) : String(value).substring(0, 100);
      Logger.log(`   ${key}: ${valueStr}`);
    }
    Logger.log('');
    
    // Test extraction
    Logger.log('🔍 Testing field extraction...');
    const formType = detectFormType_(payload);
    Logger.log(`   Detected form type: ${formType}`);
    Logger.log('');
    
    const extracted = formType === 'INTERVIEW' 
      ? extractInterviewFields_(payload) 
      : extractFormFields_(payload);
    
    Logger.log('✅ Extracted fields:');
    for (const key in extracted) {
      Logger.log(`   ${key}: ${extracted[key] || '[EMPTY]'}`);
    }
    Logger.log('');
    
    // Validate
    const validation = validateRequiredFields_(extracted, payload);
    Logger.log('📊 Validation result:');
    Logger.log(`   Valid: ${validation.isValid}`);
    if (!validation.isValid) {
      Logger.log(`   Missing fields: ${validation.missingFields.join(', ')}`);
    }
    Logger.log('');
    
    Logger.log('💡 TIP: If fields are [EMPTY], check the field names in GHL form vs extraction logic');
    
  } catch (error) {
    Logger.log('❌ TEST FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/**
 * DIAGNOSTIC: Reprocess the most recent payload to test the fix
 * This will actually create the interview submission
 */
function DIAGNOSTIC_Reprocess_Last_Webhook() {
  Logger.log('🔄 === REPROCESSING LAST WEBHOOK ===');
  Logger.log('');
  
  try {
    // Get most recent payload
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet || payloadSheet.getLastRow() <= 1) {
      Logger.log('❌ No payloads found. Submit a form first.');
      return;
    }
    
    const lastRow = payloadSheet.getLastRow();
    const payloadData = payloadSheet.getRange(lastRow, 1, 1, 6).getValues()[0];
    const rawJson = payloadData[5];
    
    Logger.log(`📦 Reprocessing payload:`);
    Logger.log(`   Payload ID: ${payloadData[0]}`);
    Logger.log(`   Original Form Type: ${payloadData[2]}`);
    Logger.log(`   Candidate: ${payloadData[3]}`);
    Logger.log('');
    
    // Parse payload
    const payload = JSON.parse(rawJson);
    
    // Detect form type with NEW logic
    const formType = detectFormType_(payload);
    Logger.log(`✅ NEW Detection: ${formType}`);
    Logger.log('');
    
    if (formType !== payloadData[2]) {
      Logger.log(`🔄 Form type changed from ${payloadData[2]} to ${formType}`);
      Logger.log('');
    }
    
    // Extract fields
    const formData = formType === 'INTERVIEW' 
      ? extractInterviewFields_(payload) 
      : extractFormFields_(payload);
    
    Logger.log('📋 Extracted data:');
    Logger.log(`   Name: ${formData.firstName} ${formData.lastName}`);
    Logger.log(`   Phone: ${formData.phone}`);
    Logger.log(`   Email: ${formData.email}`);
    Logger.log('');
    
    // Validate
    const validation = validateRequiredFields_(formData, payload);
    if (!validation.isValid) {
      Logger.log(`❌ Validation failed: ${validation.missingFields.join(', ')}`);
      return;
    }
    
    Logger.log('✅ Validation passed');
    Logger.log('');
    
    // Process submission
    Logger.log(`⚙️ Processing as ${formType}...`);
    const result = formType === 'INTERVIEW' 
      ? processInterviewSubmission_(formData, payload) 
      : processScreeningSubmission_(formData, payload);
    
    Logger.log('');
    Logger.log('🎉 === REPROCESSING COMPLETE ===');
    Logger.log(`   Candidate ID: ${result.candidateId}`);
    Logger.log(`   ${formType === 'INTERVIEW' ? 'Interview ID: ' + result.interviewId : 'Screening successful'}`);
    Logger.log('');
    Logger.log('📊 Check these sheets:');
    if (formType === 'INTERVIEW') {
      Logger.log('   - Interview_Form_Responses (new row)');
      Logger.log('   - Interview_Log (new entry)');
      Logger.log('   - Candidate_Master (updated to INTERVIEWED stage)');
    } else {
      Logger.log('   - Screening_Form_Responses (new row)');
      Logger.log('   - Screening_Log (new entry)');
      Logger.log('   - Candidate_Master (new or updated)');
    }
    
    return result;
    
  } catch (error) {
    Logger.log('❌ REPROCESSING FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/**
 * DIAGNOSTIC: Find all misclassified interview submissions in Raw_Payloads
 * This identifies payloads marked as SCREENING but are actually INTERVIEWS
 */
function DIAGNOSTIC_Find_Missed_Interviews() {
  Logger.log('🔍 === FINDING MISSED INTERVIEW SUBMISSIONS ===');
  Logger.log('');
  
  try {
    const payloadSheet = sheet_(CONFIG.SHEETS.RAW_PAYLOADS);
    if (!payloadSheet || payloadSheet.getLastRow() <= 1) {
      Logger.log('❌ No payloads found.');
      return;
    }
    
    const data = payloadSheet.getDataRange().getValues();
    const headers = data[0];
    
    Logger.log(`📦 Scanning ${data.length - 1} payloads...`);
    Logger.log('');
    
    const misclassified = [];
    
    // Check each payload
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const payloadId = row[0];
      const timestamp = row[1];
      const recordedType = row[2];
      const candidateName = row[3];
      const phone = row[4];
      const rawJson = row[5];
      
      // Skip if already marked as INTERVIEW
      if (recordedType === 'INTERVIEW') {
        continue;
      }
      
      // Parse and re-detect
      try {
        const payload = JSON.parse(rawJson);
        const actualType = detectFormType_(payload);
        
        // If detection changed to INTERVIEW, it was misclassified
        if (actualType === 'INTERVIEW' && recordedType !== 'INTERVIEW') {
          misclassified.push({
            rowIndex: i + 1,
            payloadId,
            timestamp,
            recordedType,
            actualType,
            candidateName,
            phone,
            payload
          });
        }
      } catch (parseError) {
        Logger.log(`⚠️ Row ${i + 1}: Failed to parse payload - ${parseError.toString()}`);
      }
    }
    
    Logger.log('');
    Logger.log(`📊 === SCAN RESULTS ===`);
    Logger.log(`   Total payloads scanned: ${data.length - 1}`);
    Logger.log(`   Misclassified as SCREENING: ${misclassified.length}`);
    Logger.log('');
    
    if (misclassified.length === 0) {
      Logger.log('✅ All payloads correctly classified!');
      return [];
    }
    
    Logger.log('❌ FOUND MISSED INTERVIEW SUBMISSIONS:');
    Logger.log('');
    
    misclassified.forEach((item, idx) => {
      Logger.log(`${idx + 1}. ${item.candidateName} (${item.phone})`);
      Logger.log(`   Timestamp: ${item.timestamp}`);
      Logger.log(`   Payload ID: ${item.payloadId}`);
      Logger.log(`   Recorded as: ${item.recordedType}`);
      Logger.log(`   Actually is: ${item.actualType}`);
      Logger.log('');
    });
    
    Logger.log('💡 Next step: Run DIAGNOSTIC_Reprocess_All_Missed_Interviews() to fix these');
    Logger.log('');
    
    return misclassified;
    
  } catch (error) {
    Logger.log('❌ SCAN FAILED: ' + error.toString());
    Logger.log(error.stack);
    return [];
  }
}

/**
 * DIAGNOSTIC: Reprocess all misclassified interview submissions
 * WARNING: This will create interview records for all missed submissions
 */
function DIAGNOSTIC_Reprocess_All_Missed_Interviews() {
  Logger.log('🔧 === REPROCESSING ALL MISSED INTERVIEWS ===');
  Logger.log('');
  Logger.log('⚠️  WARNING: This will process all misclassified payloads');
  Logger.log('');
  
  try {
    // Find all missed interviews
    const missed = DIAGNOSTIC_Find_Missed_Interviews();
    
    if (missed.length === 0) {
      Logger.log('✅ Nothing to reprocess!');
      return;
    }
    
    Logger.log('');
    Logger.log(`🚀 Starting reprocessing of ${missed.length} submissions...`);
    Logger.log('');
    
    const results = {
      success: [],
      failed: [],
      skipped: []
    };
    
    // Get existing interview form data once (for performance)
    const interviewFormSheet = sheet_(CONFIG.SHEETS.INTERVIEW_FORM);
    const existingFormData = interviewFormSheet.getDataRange().getValues();
    
    // Track phones we've already processed in THIS batch
    const processedInBatch = new Set();
    
    // Process each one
    missed.forEach((item, idx) => {
      Logger.log(`[${idx + 1}/${missed.length}] Processing ${item.candidateName}...`);
      
      try {
        const normalizedPhone = normalizePhone_(item.phone);
        
        // Check if already processed in a PREVIOUS run (from Interview_Form_Responses)
        let alreadyInSheet = false;
        for (let i = 1; i < existingFormData.length; i++) {
          const rowPhone = normalizePhone_(existingFormData[i][3]); // Column D is phone
          if (rowPhone === normalizedPhone) {
            alreadyInSheet = true;
            break;
          }
        }
        
        if (alreadyInSheet) {
          Logger.log(`   ⏭️  SKIPPED - Already in Interview_Form_Responses`);
          results.skipped.push(`${item.candidateName} (already in sheet)`);
          return;
        }
        
        // Check if already processed in THIS BATCH (duplicate submissions)
        if (processedInBatch.has(normalizedPhone)) {
          Logger.log(`   ⏭️  SKIPPED - Duplicate submission (already processed in this batch)`);
          results.skipped.push(`${item.candidateName} (duplicate)`);
          return;
        }
        
        // Extract and process
        const extractedData = extractInterviewFields_(item.payload);
        const validation = validateRequiredFields_(extractedData, item.payload);
        
        if (!validation.isValid) {
          Logger.log(`   ❌ FAILED - Validation: ${validation.missingFields.join(', ')}`);
          results.failed.push({ name: item.candidateName, reason: 'Validation failed' });
          return;
        }
        
        const result = processInterviewSubmission_(extractedData, item.payload);
        
        Logger.log(`   ✅ SUCCESS - Interview ID: ${result.interviewId}`);
        results.success.push(item.candidateName);
        
        // Mark this phone as processed
        processedInBatch.add(normalizedPhone);
        
        // Add to our local cache so next iteration can see it
        existingFormData.push([
          result.interviewId,
          result.candidateId,
          `${extractedData.firstName} ${extractedData.lastName}`,
          normalizedPhone,
          extractedData.email
        ]);
        
      } catch (error) {
        Logger.log(`   ❌ FAILED - ${error.toString()}`);
        results.failed.push({ name: item.candidateName, reason: error.toString() });
      }
    });
    
    Logger.log('');
    Logger.log('🎉 === REPROCESSING COMPLETE ===');
    Logger.log('');
    Logger.log(`✅ Successfully processed: ${results.success.length}`);
    if (results.success.length > 0) {
      Logger.log(`   - ${results.success.join(', ')}`);
    }
    Logger.log('');
    
    Logger.log(`⏭️  Skipped (already processed): ${results.skipped.length}`);
    if (results.skipped.length > 0) {
      Logger.log(`   - ${results.skipped.join(', ')}`);
    }
    Logger.log('');
    
    Logger.log(`❌ Failed: ${results.failed.length}`);
    if (results.failed.length > 0) {
      results.failed.forEach(f => {
        Logger.log(`   - ${f.name}: ${f.reason}`);
      });
    }
    Logger.log('');
    
    Logger.log('📊 Next steps:');
    Logger.log('1. Check Interview_Form_Responses sheet');
    Logger.log('2. Check Interview_Log sheet');
    Logger.log('3. Check Candidate_Master - should show INTERVIEWED stage');
    Logger.log('4. Run DIAGNOSTIC_Verify_Interview_Data() to confirm');
    
    return results;
    
  } catch (error) {
    Logger.log('❌ BULK REPROCESSING FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/**
 * DIAGNOSTIC: Verify interview data integrity
 * Checks if Interview_Form_Responses, Interview_Log, and Candidate_Master are in sync
 */
function DIAGNOSTIC_Verify_Interview_Data() {
  Logger.log('✅ === VERIFYING INTERVIEW DATA INTEGRITY ===');
  Logger.log('');
  
  try {
    const interviewFormSheet = sheet_(CONFIG.SHEETS.INTERVIEW_FORM);
    const interviewLogSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    
    const formData = interviewFormSheet.getDataRange().getValues();
    const logData = interviewLogSheet.getDataRange().getValues();
    const masterData = masterSheet.getDataRange().getValues();
    
    Logger.log(`📊 Data counts:`);
    Logger.log(`   Interview_Form_Responses: ${formData.length - 1} rows`);
    Logger.log(`   Interview_Log: ${logData.length - 1} entries`);
    Logger.log('');
    
    // Get candidates in INTERVIEWED stage
    let interviewedCount = 0;
    const interviewedCandidates = [];
    for (let i = 1; i < masterData.length; i++) {
      const stage = masterData[i][6]; // Column G
      if (stage === 'INTERVIEWED') {
        interviewedCount++;
        interviewedCandidates.push({
          id: masterData[i][0],
          name: `${masterData[i][1]} ${masterData[i][2]}`,
          phone: masterData[i][3]
        });
      }
    }
    
    Logger.log(`   Candidate_Master (INTERVIEWED stage): ${interviewedCount} candidates`);
    Logger.log('');
    
    // Check for mismatches
    const issues = [];
    
    if (formData.length !== logData.length) {
      issues.push(`⚠️  Form responses (${formData.length - 1}) != Log entries (${logData.length - 1})`);
    }
    
    if (interviewedCount === 0 && formData.length > 1) {
      issues.push(`❌ ${formData.length - 1} interview forms but NO candidates in INTERVIEWED stage!`);
    }
    
    if (issues.length > 0) {
      Logger.log('🔴 ISSUES FOUND:');
      issues.forEach(issue => Logger.log(`   ${issue}`));
      Logger.log('');
    } else {
      Logger.log('✅ All checks passed!');
      Logger.log('');
    }
    
    // Show recent interviews
    if (formData.length > 1) {
      Logger.log('📋 Most recent interview submissions:');
      const start = Math.max(1, formData.length - 5);
      for (let i = start; i < formData.length; i++) {
        const row = formData[i];
        Logger.log(`   ${i}. ${row[2]} | ${row[3]} | ${row[15]}`); // Name, Phone, Timestamp
      }
      Logger.log('');
    }
    
    if (interviewedCandidates.length > 0) {
      Logger.log('👥 Candidates in INTERVIEWED stage:');
      interviewedCandidates.forEach((c, idx) => {
        Logger.log(`   ${idx + 1}. ${c.name} | ${c.phone}`);
      });
      Logger.log('');
    }
    
    Logger.log('💡 TIP: If numbers don\'t match, some interviews may not have updated Candidate_Master');
    
  } catch (error) {
    Logger.log('❌ VERIFICATION FAILED: ' + error.toString());
    Logger.log(error.stack);
  }
}

/* ======================== AUTO-ARCHIVE SYSTEM ======================== */

/**
 * Ensures Candidate_Archive sheet exists, creates if not
 * @returns {GoogleAppsScript.Spreadsheet.Sheet} The archive sheet
 */
function ensureArchiveSheet_() {
  let archiveSheet = sheet_(CONFIG.SHEETS.ARCHIVE);
  
  if (!archiveSheet) {
    logDebug_('INFO', 'CREATE_ARCHIVE_SHEET', 'Creating Candidate_Archive sheet');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    archiveSheet = ss.insertSheet(CONFIG.SHEETS.ARCHIVE);
    
    // Set headers
    archiveSheet.getRange(1, 1, 1, HEADERS['Candidate_Archive'].length)
      .setValues([HEADERS['Candidate_Archive']])
      .setFontWeight('bold')
      .setBackground('#f3f3f3');
    
    logDebug_('SUCCESS', 'ARCHIVE_SHEET_CREATED', 'Created Candidate_Archive sheet');
    Logger.log('✅ Created Candidate_Archive sheet');
  }
  
  return archiveSheet;
}

/**
 * Auto-archive old candidates to keep pipeline clean.
 * Run this weekly via trigger or manually.
 * 
 * ARCHIVAL RULES:
 * - INTERVIEWED: Archive after 30 days if no decision
 * - HIRED: Archive after 7 days (successful hire)
 * - REJECTED: Archive after 7 days (not a fit)
 * - SCREENED: No auto-archive (may schedule interview later)
 */
function AUTO_Archive_Old_Candidates() {
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    
    if (!masterSheet) {
      logDebug_('ERROR', 'AUTO_ARCHIVE_NO_MASTER', 'Candidate_Master sheet not found');
      Logger.log('❌ Candidate_Master sheet not found');
      return { ok: false, error: 'Master sheet not found' };
    }
    
    // Ensure archive sheet exists
    const archiveSheet = ensureArchiveSheet_();
    const data = masterSheet.getDataRange().getValues();
    const headers = data[0];
    const archiveSheetFinal = ensureArchiveSheet_();
    
    const now = new Date();
    let archivedCount = 0;
    const archived = [];
    
    // Process from bottom to top (so row deletion doesn't mess up indices)
    for (let i = data.length - 1; i >= 1; i--) {
      const row = data[i];
      const candidateId = row[0];
      const firstName = row[1];
      const lastName = row[2];
      const stage = row[6]; // Current_Stage
      const interviewDate = row[8]; // Interview_Date
      const screeningDate = row[7]; // Screening_Date
      
      let shouldArchive = false;
      let reason = '';
      
      // Determine if should archive based on stage and age
      if (stage === 'HIRED' || stage === 'REJECTED') {
        const dateToCheck = interviewDate || screeningDate;
        if (dateToCheck) {
          const daysSince = Math.floor((now - new Date(dateToCheck)) / (1000 * 60 * 60 * 24));
          if (daysSince >= 7) {
            shouldArchive = true;
            reason = `${stage} - ${daysSince} days since last activity`;
          }
        }
      } else if (stage === 'INTERVIEWED') {
        const dateToCheck = interviewDate;
        if (dateToCheck) {
          const daysSince = Math.floor((now - new Date(dateToCheck)) / (1000 * 60 * 60 * 24));
          if (daysSince >= 30) {
            shouldArchive = true;
            reason = `No decision for 30+ days (${daysSince} days)`;
          }
        }
      }
      
      if (shouldArchive) {
        // Prepare archive row (add timestamp and reason)
        const archiveRow = [...row, now, reason];
        
        // Append to archive sheet
        archiveSheetFinal.appendRow(archiveRow);
        
        // Delete from master
        masterSheet.deleteRow(i + 1);
        
        archivedCount++;
        archived.push({
          id: candidateId,
          name: `${firstName} ${lastName}`,
          stage: stage,
          reason: reason
        });
        
        Logger.log(`📦 Archived: ${firstName} ${lastName} (${stage}) - ${reason}`);
      }
    }
    
    Logger.log('');
    Logger.log(`✅ AUTO-ARCHIVE COMPLETE: ${archivedCount} candidates archived`);
    
    if (archived.length > 0) {
      Logger.log('📋 Archived candidates:');
      archived.forEach((c, idx) => {
        Logger.log(`   ${idx + 1}. ${c.name} (${c.stage}) - ${c.reason}`);
      });
    }
    
    return {
      ok: true,
      archived: archivedCount,
      candidates: archived
    };
    
  } catch (error) {
    Logger.log('❌ AUTO-ARCHIVE ERROR: ' + error.toString());
    return { ok: false, error: error.toString() };
  }
}

/**
 * Manual archive specific candidate by ID
 * Creates archive sheet if it doesn't exist
 */
function Admin_Archive_Candidate(candidateId, reason) {
  try {
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    
    if (!masterSheet) {
      logDebug_('ERROR', 'ARCHIVE_NO_MASTER', 'Candidate_Master sheet not found');
      return { ok: false, error: 'Candidate_Master sheet not found' };
    }
    
    // Ensure archive sheet exists
    const archiveSheet = ensureArchiveSheet_();
    
    const data = masterSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === candidateId) {
        const archiveRow = [...data[i], new Date(), reason || 'Manual archive'];
        archiveSheet.appendRow(archiveRow);
        masterSheet.deleteRow(i + 1);
        
        const candidateName = `${data[i][1]} ${data[i][2]}`;
        logDebug_('SUCCESS', 'ARCHIVE_SUCCESS', `Archived candidate: ${candidateName}`, { 
          candidateId: candidateId,
          reason: reason 
        });
        
        Logger.log(`✅ Manually archived: ${candidateName}`);
        return { ok: true, candidateName: candidateName };
      }
    }
    
    logDebug_('ERROR', 'ARCHIVE_NOT_FOUND', 'Candidate not found', { candidateId: candidateId });
    return { ok: false, error: 'Candidate not found in Candidate_Master' };
    
  } catch (error) {
    logDebug_('ERROR', 'ARCHIVE_ERROR', 'Error archiving candidate', { 
      error: error.toString(),
      candidateId: candidateId 
    });
    Logger.log('❌ MANUAL ARCHIVE ERROR: ' + error.toString());
    return { ok: false, error: error.toString() };
  }
}

/**
 * Initialize archive sheet (can be called from UI)
 * @returns {Object} Success/failure result
 */
function Admin_Initialize_Archive_Sheet() {
  try {
    const archiveSheet = ensureArchiveSheet_();
    const rowCount = archiveSheet.getLastRow();
    
    logDebug_('SUCCESS', 'INIT_ARCHIVE', 'Archive sheet initialized', { 
      rows: rowCount 
    });
    
    return { 
      ok: true, 
      message: 'Candidate_Archive sheet ready',
      existingRows: rowCount - 1 // Subtract header row
    };
    
  } catch (error) {
    logDebug_('ERROR', 'INIT_ARCHIVE_ERROR', 'Failed to initialize archive sheet', { 
      error: error.toString() 
    });
    return { ok: false, error: error.toString() };
  }
}

/* ======================== SUPABASE MIGRATION ======================== */

/**
 * Get Supabase credentials from Script Properties
 */
function getSupabaseCredentials_() {
  const props = PropertiesService.getScriptProperties();
  return {
    url: props.getProperty('SUPABASE_URL'),
    anonKey: props.getProperty('SUPABASE_ANON_KEY'),
    serviceKey: props.getProperty('SUPABASE_SERVICE_KEY')
  };
}

/**
 * Insert data into Supabase via REST API
 * @param {string} tableName - The Supabase table name
 * @param {object|array} data - Single object or array of objects to insert
 * @returns {object} Response from Supabase
 */
function insertToSupabase_(tableName, data) {
  const creds = getSupabaseCredentials_();
  
  if (!creds.url || !creds.serviceKey) {
    throw new Error('Supabase credentials not configured. Run SETUP_Supabase_Credentials() first.');
  }
  
  const url = `${creds.url}/rest/v1/${tableName}`;
  
  const options = {
    method: 'post',
    headers: {
      'apikey': creds.serviceKey,
      'Authorization': `Bearer ${creds.serviceKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    payload: JSON.stringify(data),
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const statusCode = response.getResponseCode();
  
  if (statusCode >= 200 && statusCode < 300) {
    return { ok: true, status: statusCode };
  } else {
    const errorText = response.getContentText();
    Logger.log(`❌ Supabase error (${statusCode}): ${errorText}`);
    return { ok: false, status: statusCode, error: errorText };
  }
}

/**
 * Update data in Supabase table
 * @param {string} tableName - The Supabase table name
 * @param {string} idColumn - The ID column name (e.g., 'Candidate_ID')
 * @param {string} idValue - The ID value to match
 * @param {object} updateData - Data to update
 * @returns {object} Response from Supabase
 */
function updateSupabase_(tableName, idColumn, idValue, updateData) {
  const creds = getSupabaseCredentials_();
  
  if (!creds.url || !creds.serviceKey) {
    throw new Error('Supabase credentials not configured. Run SETUP_Supabase_Credentials() first.');
  }
  
  const url = `${creds.url}/rest/v1/${tableName}?${idColumn}=eq.${idValue}`;
  
  const options = {
    method: 'patch',
    headers: {
      'apikey': creds.serviceKey,
      'Authorization': `Bearer ${creds.serviceKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    payload: JSON.stringify(updateData),
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const statusCode = response.getResponseCode();
  
  if (statusCode >= 200 && statusCode < 300) {
    return { ok: true, status: statusCode };
  } else {
    const errorText = response.getContentText();
    Logger.log(`❌ Supabase update error (${statusCode}): ${errorText}`);
    return { ok: false, status: statusCode, error: errorText };
  }
}

/**
 * Delete all data from a Supabase table
 * @param {string} tableName - The Supabase table name
 * @returns {object} Response from Supabase
 */
function truncateSupabaseTable_(tableName) {
  const creds = getSupabaseCredentials_();
  
  if (!creds.url || !creds.serviceKey) {
    throw new Error('Supabase credentials not configured.');
  }
  
  // Delete all rows - use a condition that's always true (neq matches "not equal to empty string")
  // This works because we're checking if a required field exists
  const url = `${creds.url}/rest/v1/${tableName}`;
  
  const options = {
    method: 'delete',
    headers: {
      'apikey': creds.serviceKey,
      'Authorization': `Bearer ${creds.serviceKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    // Add a body with an always-true filter (delete where any primary key is not null)
    payload: JSON.stringify({}),
    muteHttpExceptions: true
  };
  
  // Construct URL with filter that matches all rows
  // Use "not.is.null" on a required field to match everything
  let deleteUrl = url;
  
  // Table-specific primary key filters
  if (tableName === 'Candidate_Master') {
    deleteUrl = `${url}?Candidate_ID=not.is.null`;
  } else if (tableName === 'Screening_Log') {
    deleteUrl = `${url}?Log_ID=not.is.null`;
  } else if (tableName === 'Interview_Log') {
    deleteUrl = `${url}?Interview_ID=not.is.null`;
  } else if (tableName === 'VA_Hours_Log') {
    deleteUrl = `${url}?Entry_ID=not.is.null`;
  } else if (tableName === 'AI_Candidate_Profiles') {
    deleteUrl = `${url}?Candidate_ID=not.is.null`;
  } else if (tableName === 'Training_Resources') {
    deleteUrl = `${url}?Resource_ID=not.is.null`;
  } else if (tableName === 'Tasks') {
    deleteUrl = `${url}?Task_ID=not.is.null`;
  }
  
  const response = UrlFetchApp.fetch(deleteUrl, options);
  const statusCode = response.getResponseCode();
  
  if (statusCode >= 200 && statusCode < 300) {
    return { ok: true, status: statusCode };
  } else {
    const errorText = response.getContentText();
    Logger.log(`❌ Truncate error (${statusCode}): ${errorText}`);
    return { ok: false, status: statusCode, error: errorText };
  }
}

/**
 * MIGRATION: Migrate all Google Sheets data to Supabase
 * This reads data from all sheets and inserts into Supabase tables
 * 
 * IMPORTANT: Run SETUP_Supabase_Credentials() first!
 * IMPORTANT: Run setup.sql in Supabase SQL Editor first to create tables!
 * 
 * NOTE: This will CLEAR all existing data in Supabase before migration!
 */
function MIGRATION_Sheets_To_Supabase() {
  Logger.log('🚀 Starting Google Sheets → Supabase migration...');
  Logger.log('');
  Logger.log('⚠️  WARNING: This will DELETE all existing data in Supabase!');
  Logger.log('');
  
  // Clear all tables first (in reverse order to respect foreign keys)
  Logger.log('🗑️  Clearing existing Supabase data...');
  const tablesToClear = [
    'AI_Candidate_Profiles',
    'Interview_Log',
    'Screening_Log',
    'VA_Hours_Log',
    'Training_Resources',
    'Tasks',
    'Candidate_Master'
  ];
  
  for (const table of tablesToClear) {
    Logger.log(`   Clearing ${table}...`);
    const result = truncateSupabaseTable_(table);
    if (!result.ok) {
      Logger.log(`   ⚠️  Warning: Could not clear ${table} - ${result.error}`);
    }
  }
  Logger.log('✅ Tables cleared');
  Logger.log('');
  
  const results = {
    Candidate_Master: 0,
    Screening_Log: 0,
    Interview_Log: 0,
    VA_Hours_Log: 0,
    AI_Candidate_Profiles: 0,
    Training_Resources: 0,
    Tasks: 0
  };
  
  const errors = [];
  const skipped = {
    Screening_Log: 0,
    Interview_Log: 0,
    AI_Candidate_Profiles: 0
  };
  
  try {
    // 1. Migrate Candidate_Master FIRST to establish all valid IDs
    Logger.log('📋 Migrating Candidate_Master...');
    const masterSheet = sheet_(CONFIG.SHEETS.MASTER);
    const validCandidateIds = new Set();
    
    if (masterSheet) {
      const masterData = masterSheet.getDataRange().getValues();
      const masterHeaders = masterData[0];
      
      for (let i = 1; i < masterData.length; i++) {
        const row = masterData[i];
        const candidate = {
          Candidate_ID: row[0],
          First_Name: row[1],
          Last_Name: row[2],
          Phone: row[3] || null,
          Email: row[4] || null,
          Source: row[5] || null,
          Current_Stage: row[6] || 'NEW',
          Screening_Date: row[7] ? new Date(row[7]).toISOString() : null,
          Interview_Date: row[8] ? new Date(row[8]).toISOString() : null,
          Notes_Concerns: row[9] || null,
          Tools_Requirements_Met: row[10] === true || row[10] === 'TRUE',
          Experience_Level: row[11] || null,
          Commute_OK: row[12] === true || row[12] === 'TRUE',
          Weekday_Daytime_Available: row[13] === true || row[13] === 'TRUE',
          Evening_Saturday_Available: row[14] === true || row[14] === 'TRUE',
          Screening_Outcome: row[15] || null,
          Interview_Outcome: row[16] || null,
          Interview_Notes: row[17] || null,
          Technical_Assessment: row[18] || null,
          Next_Action: row[19] || null,
          Next_Action_Date: row[20] ? new Date(row[20]).toISOString() : null,
          Owner: row[21] || null,
          Created_At: row[22] ? new Date(row[22]).toISOString() : new Date().toISOString(),
          Updated_At: row[23] ? new Date(row[23]).toISOString() : new Date().toISOString()
        };
        
        const result = insertToSupabase_('Candidate_Master', candidate);
        if (result.ok) {
          results.Candidate_Master++;
          validCandidateIds.add(candidate.Candidate_ID); // Track valid IDs
        } else {
          errors.push(`Candidate ${candidate.Candidate_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.Candidate_Master} candidates`);
    }
    
    // 2. Migrate Screening_Log (skip orphaned records)
    Logger.log('📋 Migrating Screening_Log...');
    const screeningSheet = sheet_(CONFIG.SHEETS.SCREENING);
    if (screeningSheet) {
      const screeningData = screeningSheet.getDataRange().getValues();
      
      for (let i = 1; i < screeningData.length; i++) {
        const row = screeningData[i];
        const candidateId = row[1];
        
        // Skip if candidate doesn't exist in master
        if (!validCandidateIds.has(candidateId)) {
          skipped.Screening_Log++;
          continue;
        }
        
        const log = {
          Log_ID: row[0],
          Candidate_ID: row[1],
          Timestamp: row[2] ? new Date(row[2]).toISOString() : new Date().toISOString(),
          First_Name: row[3],
          Last_Name: row[4],
          Phone: row[5] || null,
          Email: row[6] || null,
          Notes_Concerns: row[7] || null,
          Tools_Requirements_Met: row[8] === true || row[8] === 'TRUE',
          Experience_Level: row[9] || null,
          Commute_OK: row[10] === true || row[10] === 'TRUE',
          Weekday_Daytime_Available: row[11] === true || row[11] === 'TRUE',
          Evening_Saturday_Available: row[12] === true || row[12] === 'TRUE',
          Screening_Outcome: row[13] || null,
          Raw_Payload: row[14] || null,
          Logged_By: row[15] || null
        };
        
        const result = insertToSupabase_('Screening_Log', log);
        if (result.ok) {
          results.Screening_Log++;
        } else {
          errors.push(`Screening ${log.Log_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.Screening_Log} screening logs (${skipped.Screening_Log} skipped - orphaned)`);
    }
    
    // 3. Migrate Interview_Log (skip orphaned records)
    Logger.log('📋 Migrating Interview_Log...');
    const interviewSheet = sheet_(CONFIG.SHEETS.INTERVIEW);
    if (interviewSheet) {
      const interviewData = interviewSheet.getDataRange().getValues();
      
      for (let i = 1; i < interviewData.length; i++) {
        const row = interviewData[i];
        const candidateId = row[1];
        
        // Skip if candidate doesn't exist in master
        if (!validCandidateIds.has(candidateId)) {
          skipped.Interview_Log++;
          continue;
        }
        
        const interview = {
          Interview_ID: row[0],
          Candidate_ID: row[1],
          First_Name: row[2],
          Last_Name: row[3],
          Interview_Date: row[4] ? new Date(row[4]).toISOString() : new Date().toISOString(),
          Interview_Type: row[5] || null,
          Duration_Minutes: row[6] ? parseInt(row[6]) : null,
          Technical_Assessment: row[7] || null,
          Interview_Outcome: row[8] || null,
          Interview_Notes: row[9] || null,
          Next_Steps: row[10] || null,
          Interviewed_By: row[11] || null,
          Logged_At: row[12] ? new Date(row[12]).toISOString() : new Date().toISOString()
        };
        
        const result = insertToSupabase_('Interview_Log', interview);
        if (result.ok) {
          results.Interview_Log++;
        } else {
          errors.push(`Interview ${interview.Interview_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.Interview_Log} interviews (${skipped.Interview_Log} skipped - orphaned)`);
    }
    
    // 4. Migrate VA_Hours_Log
    Logger.log('📋 Migrating VA_Hours_Log...');
    const hoursSheet = sheet_(CONFIG.SHEETS.HOURS);
    if (hoursSheet) {
      const hoursData = hoursSheet.getDataRange().getValues();
      
      for (let i = 1; i < hoursData.length; i++) {
        const row = hoursData[i];
        const hours = {
          Entry_ID: row[0],
          Date: row[1] ? new Date(row[1]).toISOString() : new Date().toISOString(),
          Hours: parseFloat(row[2]) || 0,
          Tasks: row[3] || '',
          Logged_By: row[4] || CONFIG.VA_NAME,
          Logged_At: row[5] ? new Date(row[5]).toISOString() : new Date().toISOString(),
          AI_Summary: row[6] || null
        };
        
        const result = insertToSupabase_('VA_Hours_Log', hours);
        if (result.ok) {
          results.VA_Hours_Log++;
        } else {
          errors.push(`Hours ${hours.Entry_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.VA_Hours_Log} hours logs`);
    }
    
    // 5. Migrate AI_Candidate_Profiles (skip orphaned records)
    Logger.log('📋 Migrating AI_Candidate_Profiles...');
    const aiSheet = sheet_(CONFIG.SHEETS.AI_PROFILES);
    if (aiSheet) {
      const aiData = aiSheet.getDataRange().getValues();
      
      for (let i = 1; i < aiData.length; i++) {
        const row = aiData[i];
        const candidateId = row[0];
        
        // Skip if candidate doesn't exist in master
        if (!validCandidateIds.has(candidateId)) {
          skipped.AI_Candidate_Profiles++;
          continue;
        }
        
        const profile = {
          Candidate_ID: candidateId,
          Profile_Generated_At: row[1] ? new Date(row[1]).toISOString() : new Date().toISOString(),
          AI_Model_Used: row[2] || null,
          Profile_Summary: row[3] || null,
          Strengths: row[4] || null,
          Concerns: row[5] || null,
          Fit_Score: row[6] ? parseInt(row[6]) : null,
          Recommendation: row[7] || null,
          Full_Analysis: row[8] || null,
          Raw_Prompt_Used: row[9] || null,
          Error_Log: row[10] || null,
          Manual_Decision: row[11] || null,
          Decision_Date: row[12] ? new Date(row[12]).toISOString() : null,
          Decision_By: row[13] || null
        };
        
        const result = insertToSupabase_('AI_Candidate_Profiles', profile);
        if (result.ok) {
          results.AI_Candidate_Profiles++;
        } else {
          errors.push(`AI Profile ${profile.Candidate_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.AI_Candidate_Profiles} AI profiles (${skipped.AI_Candidate_Profiles} skipped - orphaned)`);
    }
    
    // 6. Migrate Training_Resources
    Logger.log('📋 Migrating Training_Resources...');
    const trainingSheet = sheet_(CONFIG.SHEETS.TRAINING);
    if (trainingSheet) {
      const trainingData = trainingSheet.getDataRange().getValues();
      
      for (let i = 1; i < trainingData.length; i++) {
        const row = trainingData[i];
        const resource = {
          Resource_ID: row[0],
          Title: row[1],
          Type: row[2],
          URL: row[3],
          Description: row[4] || null,
          Category: row[5] || null,
          Order: row[6] ? parseInt(row[6]) : 0,
          Created_At: row[7] ? new Date(row[7]).toISOString() : new Date().toISOString(),
          Created_By: row[8] || null
        };
        
        const result = insertToSupabase_('Training_Resources', resource);
        if (result.ok) {
          results.Training_Resources++;
        } else {
          errors.push(`Training ${resource.Resource_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.Training_Resources} training resources`);
    }
    
    // 7. Migrate Tasks
    Logger.log('📋 Migrating Tasks...');
    const tasksSheet = sheet_(CONFIG.SHEETS.TASKS);
    if (tasksSheet) {
      const tasksData = tasksSheet.getDataRange().getValues();
      
      for (let i = 1; i < tasksData.length; i++) {
        const row = tasksData[i];
        const task = {
          Task_ID: row[0],
          Title: row[1],
          Type: row[2] || null,
          Content: row[3] || null,
          URL: row[4] || null,
          Description: row[5] || null,
          Status: row[6] || 'PENDING',
          Priority: row[7] || 'MEDIUM',
          Assigned_To: row[8] || null,
          Due_Date: row[9] ? new Date(row[9]).toISOString() : null,
          Category: row[10] || null,
          Created_At: row[11] ? new Date(row[11]).toISOString() : new Date().toISOString(),
          Updated_At: new Date().toISOString(),
          Completed_At: row[14] ? new Date(row[14]).toISOString() : null
        };
        
        const result = insertToSupabase_('Tasks', task);
        if (result.ok) {
          results.Tasks++;
        } else {
          errors.push(`Task ${task.Task_ID}: ${result.error}`);
        }
      }
      Logger.log(`✅ Migrated ${results.Tasks} tasks`);
    }
    
    // Summary
    Logger.log('');
    Logger.log('🎉 Migration complete!');
    Logger.log('');
    Logger.log('📊 Summary:');
    Logger.log(`   Candidates: ${results.Candidate_Master}`);
    Logger.log(`   Screening Logs: ${results.Screening_Log} (${skipped.Screening_Log} skipped)`);
    Logger.log(`   Interview Logs: ${results.Interview_Log} (${skipped.Interview_Log} skipped)`);
    Logger.log(`   Hours Logs: ${results.VA_Hours_Log}`);
    Logger.log(`   AI Profiles: ${results.AI_Candidate_Profiles} (${skipped.AI_Candidate_Profiles} skipped)`);
    Logger.log(`   Training Resources: ${results.Training_Resources}`);
    Logger.log(`   Tasks: ${results.Tasks}`);
    Logger.log('');
    Logger.log(`ℹ️  Skipped ${skipped.Screening_Log + skipped.Interview_Log + skipped.AI_Candidate_Profiles} orphaned records (referenced deleted/archived candidates)`);
    Logger.log('');
    
    if (errors.length > 0) {
      Logger.log(`⚠️ ${errors.length} errors occurred:`);
      errors.forEach(err => Logger.log(`   - ${err}`));
    }
    
    return {
      ok: true,
      results: results,
      skipped: skipped,
      errors: errors
    };
    
  } catch (e) {
    Logger.log(`❌ Migration failed: ${e.message}`);
    Logger.log(e.stack);
    return {
      ok: false,
      error: e.message,
      results: results,
      skipped: skipped,
      errors: errors
    };
  }
}


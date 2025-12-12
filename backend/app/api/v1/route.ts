import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import OpenAI from 'openai';

// Initialize OpenAI only if API key exists
const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Helper to handle CORS
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders() });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    let result;

    switch (action) {
      case 'candidates':
        const { data: candidates } = await getSupabase()
          .from('Candidate_Master')
          .select('*, AI_Candidate_Profiles(*)')
          .order('Updated_At', { ascending: false });
        result = candidates;
        break;

      case 'aiProfiles':
        // Return candidates with AI profiles for the Reports tab
        const { data: profileCandidates } = await getSupabase()
          .from('Candidate_Master')
          .select('*, AI_Candidate_Profiles(*)')
          .order('Updated_At', { ascending: false });
        
        // Transform to match Dashboard expectations, filter out candidates without profiles
        const profiles = profileCandidates
          ?.filter(c => c.AI_Candidate_Profiles && Object.keys(c.AI_Candidate_Profiles).length > 0)
          .map(c => ({
            ...c.AI_Candidate_Profiles,
            Candidate_ID: c.Candidate_ID,
            First_Name: c.First_Name,
            Last_Name: c.Last_Name,
            Phone: c.Phone,
            Email: c.Email,
            Current_Stage: c.Current_Stage,
            Interview_Date: c.Interview_Date
          })) || [];
        
        result = profiles;
        break;

      case 'tasks':
        const { data: tasks } = await getSupabase()
          .from('Tasks')
          .select('*')
          .neq('Status', 'ARCHIVED')
          .order('Priority', { ascending: true });
        result = tasks;
        break;

      case 'hours':
        const hoursVaName = searchParams.get('vaName');
        let hoursQuery = getSupabase()
          .from('VA_Hours_Log')
          .select('*')
          .order('Date', { ascending: false })
          .limit(50);
        
        if (hoursVaName && hoursVaName !== 'DEMO') {
          hoursQuery = hoursQuery.eq('Logged_By', hoursVaName);
        }

        const { data: hours } = await hoursQuery;
        result = hours;
        break;

      case 'training':
        const { data: training } = await getSupabase()
          .from('Training_Resources')
          .select(`
            *,
            completions:Training_Completions(*)
          `)
          .order('Order', { ascending: true });
        result = training;
        break;
      
      case 'trainingCompletions':
        const vaName = searchParams.get('vaName') || 'ROSEL';
        const { data: completions } = await getSupabase()
          .from('Training_Completions')
          .select('*, resource:Training_Resources(*)')
          .eq('Completed_By', vaName)
          .order('Completed_At', { ascending: false })
          .limit(50);
        result = completions;
        break;
      
      case 'vaKnowledgeProfile':
        const profileVaName = searchParams.get('vaName') || 'ROSEL';
        const { data: profile } = await getSupabase()
          .from('VA_Knowledge_Profiles')
          .select('*')
          .eq('VA_Name', profileVaName)
          .single();
        
        // Create profile if doesn't exist
        if (!profile) {
          const { data: newProfile } = await getSupabase()
            .from('VA_Knowledge_Profiles')
            .insert({
              VA_Name: profileVaName,
              Skill_Competencies: {},
              Top_Skill_Gaps: [],
              Recommended_Trainings: []
            })
            .select()
            .single();
          result = newProfile;
        } else {
          result = profile;
        }
        break;
      
      case 'trainingAnalytics':
        const analyticsVaName = searchParams.get('vaName') || 'ROSEL';
        const category = searchParams.get('category');
        
        let analyticsQuery = getSupabase()
          .from('Training_Analytics')
          .select('*')
          .eq('VA_Name', analyticsVaName)
          .order('Analysis_Date', { ascending: false });
        
        if (category) {
          analyticsQuery = analyticsQuery.eq('Category', category);
        }
        
        const { data: analytics } = await analyticsQuery;
        result = analytics;
        break;
        
      case 'updateTaskStatus':
        const taskId = searchParams.get('taskId');
        const status = searchParams.get('status');
        if (taskId && status) {
          const { data: updatedTask } = await getSupabase()
            .from('Tasks')
            .update({ 
              Status: status, 
              Completed_At: status === 'COMPLETED' ? new Date().toISOString() : null 
            })
            .eq('Task_ID', taskId)
            .select()
            .single();
          result = updatedTask;
        }
        break;

      case 'refineTask':
        const title = searchParams.get('title');
        const description = searchParams.get('description');
        if (title && description && openai) {
          // Call OpenAI
          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are an expert SOP writer. Convert rough notes into a clear, step-by-step Standard Operating Procedure." },
              { role: "user", content: `Task: ${title}\nNotes: ${description}` }
            ],
            model: "gpt-4o",
          });
          result = { refinedDescription: completion.choices[0].message.content };
        } else if (!openai) {
          result = { error: 'OpenAI API not configured' };
        }
        break;

      case 'refineExistingTask':
        const refineTaskId = searchParams.get('taskId');
        const feedback = searchParams.get('feedback');
        
        if (refineTaskId && feedback && openai) {
          const { data: task } = await getSupabase()
            .from('Tasks')
            .select('*')
            .eq('Task_ID', refineTaskId)
            .single();
          if (!task) throw new Error('Task not found');

          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are a Revenue Operations Director. Clarify tasks to ensure high performance." },
              { role: "user", content: `CURRENT TASK:\nTitle: ${task.Title}\nDescription: ${task.Description}\n\nFEEDBACK: ${feedback}\n\nRewrite the description.` }
            ],
            model: "gpt-4o",
          });
          
          const newDescription = completion.choices[0].message.content;
          await getSupabase()
            .from('Tasks')
            .update({ Description: newDescription })
            .eq('Task_ID', refineTaskId);
          
          result = { newDescription };
        } else if (!openai) {
          result = { error: 'OpenAI API not configured' };
        }
        break;

      case 'archiveCandidate':
        const candidateId = searchParams.get('candidateId');
        // In a real DB, we might just set a status flag instead of moving tables
        if (candidateId) {
          const { data: updatedCandidate } = await getSupabase()
            .from('Candidate_Master')
            .update({ Current_Stage: 'ARCHIVED' })
            .eq('Candidate_ID', candidateId)
            .select()
            .single();
          result = updatedCandidate;
        }
        break;

      case 'upcomingMeetings':
        // Get meetings scheduled in the future or today
        const now = new Date().toISOString();
        const { data: upcomingMeetings } = await getSupabase()
          .from('Meetings')
          .select(`
            *,
            candidate:Candidate_Master(
              Candidate_ID,
              First_Name,
              Last_Name,
              Phone,
              Email
            ),
            attendees:Meeting_Attendees(*)
          `)
          .gte('Scheduled_At', now)
          .in('Status', ['SCHEDULED', 'RESCHEDULED'])
          .order('Scheduled_At', { ascending: true })
          .limit(20);
        result = upcomingMeetings;
        break;

      case 'meetingHistory':
        // Get past/completed meetings
        const historyLimit = parseInt(searchParams.get('limit') || '50');
        const { data: meetingHistory } = await getSupabase()
          .from('Meetings')
          .select(`
            *,
            candidate:Candidate_Master(
              Candidate_ID,
              First_Name,
              Last_Name,
              Phone
            )
          `)
          .in('Status', ['COMPLETED', 'CANCELLED', 'NO_SHOW'])
          .order('Completed_At', { ascending: false })
          .limit(historyLimit);
        result = meetingHistory;
        break;

      case 'meeting':
        // Get single meeting by ID
        const meetingId = searchParams.get('meetingId');
        if (meetingId) {
          const { data: meeting } = await getSupabase()
            .from('Meetings')
            .select(`
              *,
              candidate:Candidate_Master(*),
              attendees:Meeting_Attendees(*)
            `)
            .eq('Meeting_ID', meetingId)
            .single();
          result = meeting;
        }
        break;

      case 'availableSlots':
        // Calculate next 5 available meeting slots
        // Simple implementation: suggest next 5 business days at 10am, 2pm, 4pm
        const availableSlots = [];
        const startDate = new Date();
        startDate.setDate(startDate.getDate() + 1); // Tomorrow
        
        // Get existing meetings to avoid conflicts
        const { data: existingMeetings } = await getSupabase()
          .from('Meetings')
          .select('Scheduled_At, Duration_Minutes')
          .gte('Scheduled_At', startDate.toISOString())
          .in('Status', ['SCHEDULED', 'RESCHEDULED']);
        
        // ... (rest of availableSlots logic would go here, simplified for now)
        result = []; 
        break;

      case 'submitTrainingCompletion':
        const s_resourceId = searchParams.get('resourceId');
        const s_vaName = searchParams.get('vaName');
        const s_notes = searchParams.get('notes');
        const s_rating = parseInt(searchParams.get('rating') || '0');
        const s_timeSpent = parseInt(searchParams.get('timeSpent') || '0');

        if (!s_resourceId || !s_vaName || !s_notes) {
          throw new Error('Missing required fields');
        }

        // 1. Fetch Resource Details
        const { data: resource } = await getSupabase()
          .from('Training_Resources')
          .select('*')
          .eq('Resource_ID', s_resourceId)
          .single();

        if (!resource) throw new Error('Resource not found');

        // 2. AI Analysis
        let aiAnalysis = {
          concepts: [],
          gaps: [],
          confidence: 0,
          raw: ''
        };

        if (openai) {
          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are an expert Learning & Development Analyst. Analyze the student's notes against the training material to assess comprehension." },
              { role: "user", content: `
                TRAINING TITLE: ${resource.Title}
                EXPECTED SKILLS: ${resource.Skills_Taught || 'General Knowledge'}
                
                STUDENT NOTES:
                ${s_notes}
                
                Analyze the notes and return a JSON object with:
                1. "concepts": Array of specific skills/concepts demonstrated in the notes.
                2. "gaps": Array of missing concepts or misunderstandings.
                3. "confidence": Integer 0-100 representing mastery level.
                4. "feedback": Brief constructive feedback.
              ` }
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" }
          });
          
          const content = completion.choices[0].message.content;
          if (content) {
            const parsed = JSON.parse(content);
            aiAnalysis = {
              concepts: parsed.concepts || [],
              gaps: parsed.gaps || [],
              confidence: parsed.confidence || 0,
              raw: content
            };
          }
        }

        // 3. Insert Completion
        const { data: newCompletion, error: insertError } = await getSupabase()
          .from('Training_Completions')
          .insert({
            Resource_ID: s_resourceId,
            Completed_By: s_vaName,
            Notes_Learned: s_notes,
            Comprehension_Rating: s_rating,
            Time_Spent_Minutes: s_timeSpent,
            AI_Extracted_Concepts: JSON.stringify(aiAnalysis.concepts),
            AI_Knowledge_Gaps: JSON.stringify(aiAnalysis.gaps),
            AI_Confidence_Score: aiAnalysis.confidence,
            AI_Analysis_Raw: aiAnalysis.raw
          })
          .select()
          .single();

        if (insertError) throw insertError;

        // 4. Update Profile (Simplified)
        // In a real app, we'd recalculate the whole profile here
        
        result = newCompletion;
        break;

      case 'addTrainingResource':
        const t_title = searchParams.get('title');
        const t_url = searchParams.get('url');
        const t_category = searchParams.get('category');
        const t_desc = searchParams.get('description');

        if (!t_title || !t_url) throw new Error('Missing title or URL');

        // AI Scan for Skills
        let t_skills = 'General';
        let t_difficulty = 'BEGINNER';
        let t_minutes = 15;

        if (openai && t_desc) {
           const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "Extract metadata from training description." },
              { role: "user", content: `Title: ${t_title}\nDescription: ${t_desc}\n\nReturn JSON: { "skills": "comma, separated, list", "difficulty": "BEGINNER/INTERMEDIATE/ADVANCED", "minutes": integer }` }
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" }
          });
          const parsed = JSON.parse(completion.choices[0].message.content || '{}');
          t_skills = parsed.skills || t_skills;
          t_difficulty = parsed.difficulty || t_difficulty;
          t_minutes = parsed.minutes || t_minutes;
        }

        const { data: newResource } = await getSupabase()
          .from('Training_Resources')
          .insert({
            Title: t_title,
            URL: t_url,
            Category: t_category || 'General',
            Description: t_desc,
            Skills_Taught: t_skills,
            Difficulty_Level: t_difficulty,
            Estimated_Minutes: t_minutes
          })
          .select()
          .single();
        
        result = newResource;
        break;

        
        const existingTimes = (existingMeetings || []).map(m => new Date(m.Scheduled_At).getTime());
        
        for (let day = 0; day < 7; day++) {
          const date = new Date(startDate);
          date.setDate(date.getDate() + day);
          
          // Skip weekends
          if (date.getDay() === 0 || date.getDay() === 6) continue;
          
          // Morning slot (10 AM)
          const morning = new Date(date);
          morning.setHours(10, 0, 0, 0);
          if (!existingTimes.includes(morning.getTime())) {
            availableSlots.push({
              start: morning.toISOString(),
              end: new Date(morning.getTime() + 30 * 60000).toISOString()
            });
          }
          
          // Afternoon slot (2 PM)
          const afternoon = new Date(date);
          afternoon.setHours(14, 0, 0, 0);
          if (!existingTimes.includes(afternoon.getTime())) {
            availableSlots.push({
              start: afternoon.toISOString(),
              end: new Date(afternoon.getTime() + 30 * 60000).toISOString()
            });
          }
          
          // Evening slot (4 PM)
          const evening = new Date(date);
          evening.setHours(16, 0, 0, 0);
          if (!existingTimes.includes(evening.getTime())) {
            availableSlots.push({
              start: evening.toISOString(),
              end: new Date(evening.getTime() + 30 * 60000).toISOString()
            });
          }
          
          if (availableSlots.length >= 5) break;
        }
        
        result = { slots: availableSlots.slice(0, 5) };
        break;

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400, headers: corsHeaders() });
    }

    // Special case: aiProfiles returns as "profiles" for Dashboard compatibility
    const responseKey = action === 'aiProfiles' ? 'profiles' : action;
    return NextResponse.json({ ok: true, [responseKey]: result }, { headers: corsHeaders() });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    let result;

    switch (action) {
      case 'logHours':
        // body: { date, hours, tasks }
        // AI Analysis only if OpenAI is configured
        let aiSummary = 'AI analysis not configured';
        
        if (openai) {
          const analysis = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are a Revenue Operations Director. Analyze this work log." },
              { role: "user", content: body.tasks }
            ],
            model: "gpt-4o",
          });
          aiSummary = analysis.choices[0].message.content || '';
        }

        const { data: hoursLog } = await getSupabase()
          .from('VA_Hours_Log')
          .insert({
            Date: new Date(body.date).toISOString(),
            Hours: parseFloat(body.hours),
            Tasks: body.tasks,
            Logged_By: 'ROSEL', // Default for now
            AI_Summary: aiSummary
          })
          .select()
          .single();
        result = hoursLog;
        break;

      case 'addTask':
        const { data: newTask } = await getSupabase()
          .from('Tasks')
          .insert({
            Title: body.title,
            Description: body.description,
            Priority: body.priority,
            Due_Date: body.dueDate ? new Date(body.dueDate).toISOString() : null,
            Status: 'PENDING'
          })
          .select()
          .single();
        result = newTask;
        break;
      
      case 'completeTraining':
        // body: { resourceId, completedBy, notesLearned, comprehensionRating, timeSpentMinutes }
        
        // AI Analysis of learnings
        let aiAnalysis = null;
        if (openai && body.notesLearned) {
          const { data: trainingResource } = await getSupabase()
            .from('Training_Resources')
            .select('*')
            .eq('Resource_ID', body.resourceId)
            .single();
          
          const analysisPrompt = `
You are an expert training analyst. A VA just completed a training video and wrote notes about what they learned.

TRAINING: ${trainingResource?.Title || 'Unknown'}
CATEGORY: ${trainingResource?.Category || 'General'}
SKILLS TAUGHT: ${trainingResource?.Skills_Taught || 'Not specified'}

VA'S LEARNING NOTES:
${body.notesLearned}

Provide a JSON response with:
1. "extractedConcepts": Array of key concepts the VA successfully learned
2. "knowledgeGaps": Array of topics they might still be weak on or didn't mention
3. "confidenceScore": 0-100 assessment of their mastery based on their notes
4. "recommendations": Suggested next steps or areas to reinforce

Format: JSON only, no markdown.
`;

          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are a training effectiveness analyst. Always respond with valid JSON." },
              { role: "user", content: analysisPrompt }
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" }
          });
          
          try {
            aiAnalysis = JSON.parse(completion.choices[0].message.content || '{}');
          } catch (e) {
            aiAnalysis = { error: 'Failed to parse AI response' };
          }
        }
        
        // Create completion record
        const { data: trainingCompletion } = await getSupabase()
          .from('Training_Completions')
          .insert({
            Resource_ID: body.resourceId,
            Completed_By: body.completedBy || 'ROSEL',
            Notes_Learned: body.notesLearned,
            Comprehension_Rating: body.comprehensionRating,
            Time_Spent_Minutes: body.timeSpentMinutes,
            AI_Extracted_Concepts: aiAnalysis?.extractedConcepts ? JSON.stringify(aiAnalysis.extractedConcepts) : null,
            AI_Knowledge_Gaps: aiAnalysis?.knowledgeGaps ? JSON.stringify(aiAnalysis.knowledgeGaps) : null,
            AI_Confidence_Score: aiAnalysis?.confidenceScore || null,
            AI_Analysis_Raw: aiAnalysis ? JSON.stringify(aiAnalysis) : null
          })
          .select('*, resource:Training_Resources(*)')
          .single();
        result = trainingCompletion;
        
        // Update VA Knowledge Profile
        await updateVaKnowledgeProfile(body.completedBy || 'ROSEL', body.resourceId, aiAnalysis);
        
        break;

      case 'scheduleMeeting':
        // body: { candidateId, meetingType, scheduledAt, durationMinutes, notes, scheduledBy }
        const meetingData: any = {
          Candidate_ID: body.candidateId || null,
          Meeting_Type: body.meetingType,
          Scheduled_At: new Date(body.scheduledAt).toISOString(),
          Duration_Minutes: body.durationMinutes || 30,
          Scheduled_By: body.scheduledBy || 'ROSEL',
          Meeting_Notes: body.notes || null,
          Provider: body.provider || 'MANUAL',
          Status: 'SCHEDULED'
        };
        
        // If Calendly is configured, create event there
        if (body.provider === 'CALENDLY' && process.env.CALENDLY_API_KEY) {
          // TODO: Implement Calendly API integration
          // For now, just create a placeholder URL
          meetingData.Meeting_URL = `https://calendly.com/home2smart/interview-${Date.now()}`;
          meetingData.Join_URL = meetingData.Meeting_URL;
        }
        
        const { data: scheduledMeeting } = await getSupabase()
          .from('Meetings')
          .insert(meetingData)
          .select('*, candidate:Candidate_Master(*)')
          .single();
        result = scheduledMeeting;
        
        // Update candidate's next action if meeting is for a candidate
        if (body.candidateId) {
          await getSupabase()
            .from('Candidate_Master')
            .update({
              Next_Action: `${body.meetingType} scheduled`,
              Next_Action_Date: new Date(body.scheduledAt).toISOString()
            })
            .eq('Candidate_ID', body.candidateId);
        }
        break;

      case 'completeMeeting':
        // body: { meetingId, outcome, outcomeNotes, updateCandidateStage }
        const { data: completedMeeting } = await getSupabase()
          .from('Meetings')
          .update({
            Status: 'COMPLETED',
            Outcome: body.outcome,
            Outcome_Notes: body.outcomeNotes,
            Completed_At: new Date().toISOString()
          })
          .eq('Meeting_ID', body.meetingId)
          .select('*, candidate:Candidate_Master(*)')
          .single();
        result = completedMeeting;
        
        // Update candidate pipeline stage if requested
        if (body.updateCandidateStage && completedMeeting?.Candidate_ID) {
          await getSupabase()
            .from('Candidate_Master')
            .update({
              Current_Stage: body.updateCandidateStage,
              Interview_Outcome: body.outcome
            })
            .eq('Candidate_ID', completedMeeting.Candidate_ID);
        }
        break;

      case 'rescheduleMeeting':
        // body: { meetingId, newScheduledAt, reason }
        const { data: rescheduledMeeting } = await getSupabase()
          .from('Meetings')
          .update({
            Scheduled_At: new Date(body.newScheduledAt).toISOString(),
            Status: 'RESCHEDULED',
            Cancelled_Reason: body.reason
          })
          .eq('Meeting_ID', body.meetingId)
          .select('*, candidate:Candidate_Master(*)')
          .single();
        result = rescheduledMeeting;
        break;

      case 'cancelMeeting':
        // body: { meetingId, reason }
        const { data: cancelledMeeting } = await getSupabase()
          .from('Meetings')
          .update({
            Status: 'CANCELLED',
            Cancelled_At: new Date().toISOString(),
            Cancelled_Reason: body.reason
          })
          .eq('Meeting_ID', body.meetingId)
          .select()
          .single();
        result = cancelledMeeting;
        break;

      case 'createTraining':
        // body: { title, type, url, description, category, skillsTaught, difficultyLevel, estimatedMinutes, createdBy }
        const { data: newTraining } = await getSupabase()
          .from('Training_Resources')
          .insert({
            Resource_ID: crypto.randomUUID(),
            Title: body.title,
            Type: body.type || 'Video',
            URL: body.url,
            Description: body.description || null,
            Category: body.category || 'General',
            Skills_Taught: body.skillsTaught || null,
            Difficulty_Level: body.difficultyLevel || 'BEGINNER',
            Estimated_Minutes: body.estimatedMinutes || null,
            Created_By: body.createdBy || 'ADMIN',
            Order: body.order || 0
          })
          .select()
          .single();
        result = newTraining;
        break;

      case 'updateTraining':
        // body: { resourceId, ...updates }
        const updateData: any = {};
        if (body.title) updateData.Title = body.title;
        if (body.type) updateData.Type = body.type;
        if (body.url) updateData.URL = body.url;
        if (body.description !== undefined) updateData.Description = body.description;
        if (body.category) updateData.Category = body.category;
        if (body.skillsTaught !== undefined) updateData.Skills_Taught = body.skillsTaught;
        if (body.difficultyLevel) updateData.Difficulty_Level = body.difficultyLevel;
        if (body.estimatedMinutes !== undefined) updateData.Estimated_Minutes = body.estimatedMinutes;
        if (body.order !== undefined) updateData.Order = body.order;

        const { data: updatedTraining } = await getSupabase()
          .from('Training_Resources')
          .update(updateData)
          .eq('Resource_ID', body.resourceId)
          .select()
          .single();
        result = updatedTraining;
        break;

      case 'deleteTraining':
        // body: { resourceId }
        const { data: deletedTraining } = await getSupabase()
          .from('Training_Resources')
          .delete()
          .eq('Resource_ID', body.resourceId)
          .select()
          .single();
        result = deletedTraining;
        break;

      case 'getVaProfile':
        // body: { vaName }
        const { data: vaProfile } = await getSupabase()
          .from('VaKnowledgeProfile')
          .select('*')
          .eq('VA_Name', body.vaName || 'ROSEL')
          .single();
        result = vaProfile;
        break;

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400, headers: corsHeaders() });
    }

    return NextResponse.json({ ok: true, result }, { headers: corsHeaders() });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
  }
}

/**
 * Update VA's knowledge profile based on training completion
 */
async function updateVaKnowledgeProfile(vaName: string, resourceId: string, aiAnalysis: any) {
  try {
    // Get or create profile
    const { data: existingProfile } = await getSupabase()
      .from('VA_Knowledge_Profiles')
      .select('*')
      .eq('VA_Name', vaName)
      .single();
    
    let profile = existingProfile;
    if (!profile) {
      const { data: newProfile } = await getSupabase()
        .from('VA_Knowledge_Profiles')
        .insert({
          VA_Name: vaName,
          Skill_Competencies: {},
          Top_Skill_Gaps: [],
          Recommended_Trainings: []
        })
        .select()
        .single();
      profile = newProfile;
    }
    
    // Get training resource to extract skills
    const { data: resource } = await getSupabase()
      .from('Training_Resources')
      .select('*')
      .eq('Resource_ID', resourceId)
      .single();
    
    // Parse existing competencies
    const competencies = profile?.Skill_Competencies || {};
    
    // Update skills from this training
    if (resource?.Skills_Taught) {
      const skills = resource.Skills_Taught.split(',').map((s: string) => s.trim());
      const confidenceScore = aiAnalysis?.confidenceScore || 70;
      
      skills.forEach((skill: string) => {
        if (!competencies[skill]) {
          competencies[skill] = {
            score: confidenceScore,
            lastUpdated: new Date().toISOString(),
            trainingCount: 1
          };
        } else {
          // Update existing skill (weighted average)
          const current = competencies[skill];
          competencies[skill] = {
            score: Math.round((current.score + confidenceScore) / 2),
            lastUpdated: new Date().toISOString(),
            trainingCount: current.trainingCount + 1
          };
        }
      });
    }
    
    // Calculate overall mastery score (average of all skills)
    const skillScores = Object.values(competencies).map((c: any) => c.score);
    const overallScore = skillScores.length > 0
      ? Math.round(skillScores.reduce((a: number, b: number) => a + b, 0) / skillScores.length)
      : 0;
    
    // Get total trainings count
    const { count: totalCount } = await getSupabase()
      .from('Training_Completions')
      .select('*', { count: 'exact', head: true })
      .eq('Completed_By', vaName);
    
    // Get total learning hours
    const { data: completions } = await getSupabase()
      .from('Training_Completions')
      .select('Time_Spent_Minutes')
      .eq('Completed_By', vaName);
    const totalMinutes = (completions || []).reduce((sum, c) => sum + (c.Time_Spent_Minutes || 0), 0);
    
    // Extract skill gaps from AI analysis
    const skillGaps = aiAnalysis?.knowledgeGaps || [];
    
    // Update profile
    await getSupabase()
      .from('VA_Knowledge_Profiles')
      .update({
        Skill_Competencies: competencies,
        Total_Trainings_Completed: totalCount || 0,
        Total_Learning_Hours: totalMinutes / 60,
        Overall_Mastery_Score: overallScore,
        Top_Skill_Gaps: skillGaps,
        Last_Analyzed_At: new Date().toISOString()
      })
      .eq('VA_Name', vaName);
    
  } catch (error) {
    console.error('Error updating VA knowledge profile:', error);
  }
}

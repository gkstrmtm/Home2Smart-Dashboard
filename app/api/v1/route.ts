import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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
        result = await prisma.candidate.findMany({
          orderBy: { updatedAt: 'desc' },
          include: { aiProfile: true }
        });
        break;

      case 'tasks':
        result = await prisma.task.findMany({
          where: { status: { not: 'ARCHIVED' } },
          orderBy: { priority: 'asc' } // High (1) -> Low (3)
        });
        break;

      case 'hours':
        // Support vaName filtering
        const hoursVaName = searchParams.get('vaName');
        const hoursWhere = hoursVaName && hoursVaName !== 'DEMO' 
          ? { loggedBy: hoursVaName }
          : {};
        
        result = await prisma.vaHoursLog.findMany({
          where: hoursWhere,
          orderBy: { date: 'desc' },
          take: 50
        });
        break;

      case 'training':
        result = await prisma.trainingResource.findMany({
          orderBy: { order: 'asc' }
        });
        break;
        
      case 'updateTaskStatus':
        const taskId = searchParams.get('taskId');
        const status = searchParams.get('status');
        if (taskId && status) {
          result = await prisma.task.update({
            where: { id: taskId },
            data: { 
              status, 
              completedAt: status === 'COMPLETED' ? new Date() : null 
            }
          });
        }
        break;

      case 'refineTask':
        const title = searchParams.get('title');
        const description = searchParams.get('description');
        if (title && description) {
          // Call OpenAI
          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are an expert SOP writer. Convert rough notes into a clear, step-by-step Standard Operating Procedure." },
              { role: "user", content: `Task: ${title}\nNotes: ${description}` }
            ],
            model: "gpt-4",
          });
          result = { refinedDescription: completion.choices[0].message.content };
        }
        break;

      case 'refineExistingTask':
        const refineTaskId = searchParams.get('taskId');
        const feedback = searchParams.get('feedback');
        
        if (refineTaskId && feedback) {
          const task = await prisma.task.findUnique({ where: { id: refineTaskId } });
          if (!task) throw new Error('Task not found');

          const completion = await openai.chat.completions.create({
            messages: [
              { role: "system", content: "You are a Revenue Operations Director. Clarify tasks to ensure high performance." },
              { role: "user", content: `CURRENT TASK:\nTitle: ${task.title}\nDescription: ${task.description}\n\nFEEDBACK: ${feedback}\n\nRewrite the description.` }
            ],
            model: "gpt-4",
          });
          
          const newDescription = completion.choices[0].message.content;
          await prisma.task.update({
            where: { id: refineTaskId },
            data: { description: newDescription }
          });
          
          result = { newDescription };
        }
        break;

      case 'archiveCandidate':
        const candidateId = searchParams.get('candidateId');
        // In a real DB, we might just set a status flag instead of moving tables
        if (candidateId) {
          result = await prisma.candidate.update({
            where: { id: candidateId },
            data: { currentStage: 'ARCHIVED' }
          });
        }
        break;

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400, headers: corsHeaders() });
    }

    return NextResponse.json({ ok: true, [action === 'candidates' ? 'data' : action]: result }, { headers: corsHeaders() });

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
        // body: { date, hours, tasks, vaName, analysisPrompt }
        // AI Analysis
        const systemPrompt = body.analysisPrompt 
          ? "You are a Revenue Operations Director. " + body.analysisPrompt
          : "You are a Revenue Operations Director. Analyze this work log.";
        
        const analysis = await openai.chat.completions.create({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: body.tasks }
          ],
          model: "gpt-4",
        });
        
        const aiSummary = analysis.choices[0].message.content;

        // Use vaName from body, fallback to 'ROSEL' if not provided
        const loggedBy = body.vaName || 'ROSEL';

        result = await prisma.vaHoursLog.create({
          data: {
            date: new Date(body.date),
            hours: parseFloat(body.hours),
            tasks: body.tasks,
            loggedBy: loggedBy,
            aiSummary: aiSummary
          }
        });
        break;

      case 'addTask':
        result = await prisma.task.create({
          data: {
            title: body.title,
            description: body.description,
            priority: body.priority,
            dueDate: body.dueDate ? new Date(body.dueDate) : null,
            status: 'PENDING'
          }
        });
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

import { publicProcedure } from '../../../trpc';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

// Define the pending task schema
const pendingTaskSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  due_date: z.string().optional(),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]).default("pending"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  user_id: z.string().uuid().optional(),
  event_id: z.string().uuid().optional(),
  gift_id: z.string().uuid().optional(),
  reminder_set: z.boolean().default(false),
  reminder_date: z.string().optional(),
});

// Get all pending tasks
export const getAllPendingTasksProcedure = publicProcedure
  .input(z.object({
    userId: z.string().uuid().optional(),
    eventId: z.string().uuid().optional(),
    status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
  }).optional())
  .query(async ({ input }) => {
    try {
      let query = supabase.from('pending_tasks').select('*');
      
      // Apply filters if provided
      if (input?.userId) {
        query = query.eq('user_id', input.userId);
      }
      
      if (input?.eventId) {
        query = query.eq('event_id', input.eventId);
      }
      
      if (input?.status) {
        query = query.eq('status', input.status);
      }
      
      if (input?.priority) {
        query = query.eq('priority', input.priority);
      }
      
      // Order by due date (closest first) and then by priority
      query = query.order('due_date', { ascending: true })
                  .order('due_date', { ascending: true, nullsFirst: false }) // This puts nulls last
                  .order('priority', { ascending: false });
      
      const { data, error } = await query;
      
      if (error) {
        console.error("Error fetching pending tasks:", error);
        throw new Error(`Failed to fetch pending tasks: ${error.message}`);
      }
      
      return data || [];
    } catch (error) {
      console.error("Error in getAllPendingTasksProcedure:", error);
      throw new Error(`Failed to fetch pending tasks: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

// Get a pending task by ID
export const getPendingTaskByIdProcedure = publicProcedure
  .input(z.object({
    id: z.string().uuid(),
  }))
  .query(async ({ input }) => {
    try {
      const { data, error } = await supabase
        .from('pending_tasks')
        .select('*')
        .eq('id', input.id)
        .single();
      
      if (error) {
        console.error("Error fetching pending task:", error);
        throw new Error(`Failed to fetch pending task: ${error.message}`);
      }
      
      return data;
    } catch (error) {
      console.error("Error in getPendingTaskByIdProcedure:", error);
      throw new Error(`Failed to fetch pending task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

// Create a new pending task
export const createPendingTaskProcedure = publicProcedure
  .input(pendingTaskSchema)
  .mutation(async ({ input }) => {
    try {
      const { data, error } = await supabase
        .from('pending_tasks')
        .insert({
          title: input.title,
          description: input.description,
          due_date: input.due_date,
          status: input.status,
          priority: input.priority,
          user_id: input.user_id,
          event_id: input.event_id,
          gift_id: input.gift_id,
          reminder_set: input.reminder_set,
          reminder_date: input.reminder_date,
        })
        .select()
        .single();
      
      if (error) {
        console.error("Error creating pending task:", error);
        throw new Error(`Failed to create pending task: ${error.message}`);
      }
      
      return data;
    } catch (error) {
      console.error("Error in createPendingTaskProcedure:", error);
      throw new Error(`Failed to create pending task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

// Update a pending task
export const updatePendingTaskProcedure = publicProcedure
  .input(pendingTaskSchema.extend({
    id: z.string().uuid(),
  }))
  .mutation(async ({ input }) => {
    try {
      const { data, error } = await supabase
        .from('pending_tasks')
        .update({
          title: input.title,
          description: input.description,
          due_date: input.due_date,
          status: input.status,
          priority: input.priority,
          user_id: input.user_id,
          event_id: input.event_id,
          gift_id: input.gift_id,
          reminder_set: input.reminder_set,
          reminder_date: input.reminder_date,
          updated_at: new Date().toISOString(),
          ...(input.status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
        })
        .eq('id', input.id)
        .select()
        .single();
      
      if (error) {
        console.error("Error updating pending task:", error);
        throw new Error(`Failed to update pending task: ${error.message}`);
      }
      
      return data;
    } catch (error) {
      console.error("Error in updatePendingTaskProcedure:", error);
      throw new Error(`Failed to update pending task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

// Delete a pending task
export const deletePendingTaskProcedure = publicProcedure
  .input(z.object({
    id: z.string().uuid(),
  }))
  .mutation(async ({ input }) => {
    try {
      const { error } = await supabase
        .from('pending_tasks')
        .delete()
        .eq('id', input.id);
      
      if (error) {
        console.error("Error deleting pending task:", error);
        throw new Error(`Failed to delete pending task: ${error.message}`);
      }
      
      return { success: true, id: input.id };
    } catch (error) {
      console.error("Error in deletePendingTaskProcedure:", error);
      throw new Error(`Failed to delete pending task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });
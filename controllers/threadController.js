'use strict';

const { ObjectId } = require('mongodb');

class ThreadController {
  constructor(db) {
    this.db = db;
    this.collection = db.collection('threads');
  }

  async createThread(board, text, deletePassword) {
    const newThread = {
      _id: new ObjectId(),
      text,
      created_on: new Date(),
      bumped_on: new Date(),
      reported: false,
      delete_password: deletePassword,
      replies: [],
      board
    };

    const result = await this.collection.insertOne(newThread);
    return {
      _id: result.insertedId.toString(),
      text: newThread.text,
      created_on: newThread.created_on,
      bumped_on: newThread.bumped_on,
      replies: []
    };
  }

  async getRecentThreads(board) {
    const threads = await this.collection
      .find({ board }, { projection: { delete_password: 0, reported: 0, board: 0 } })
      .sort({ bumped_on: -1 })
      .limit(10)
      .toArray();

    return threads.map(thread => ({
      _id: thread._id.toString(),
      text: thread.text,
      created_on: thread.created_on,
      bumped_on: thread.bumped_on,
      replies: thread.replies
        .sort((a, b) => b.created_on - a.created_on)
        .slice(0, 3)
        .map(reply => ({
          _id: reply._id.toString(),
          text: reply.text,
          created_on: reply.created_on
        }))
    }));
  }

  async reportThread(board, threadId) {
    const result = await this.collection.updateOne(
      { _id: new ObjectId(threadId), board },
      { $set: { reported: true } }
    );

    if (result.matchedCount === 0) return 'thread not found';
    return 'success';
  }

  async deleteThread(board, threadId, deletePassword) {
    const thread = await this.collection.findOne({ _id: new ObjectId(threadId), board });
    if (!thread) return 'thread not found';
    if (thread.delete_password !== deletePassword) return 'incorrect password';

    const result = await this.collection.deleteOne({ _id: new ObjectId(threadId), board });
    return result.deletedCount === 1 ? 'success' : 'thread not found';
  }

  async getThreadWithReplies(board, threadId) {
    const thread = await this.collection.findOne(
      { _id: new ObjectId(threadId), board },
      { projection: { delete_password: 0, reported: 0, board: 0 } }
    );

    if (!thread) return 'thread not found';

    const sanitizedReplies = thread.replies.map(reply => ({
      _id: reply._id.toString(),
      text: reply.text,
      created_on: reply.created_on
    }));

    return {
      _id: thread._id.toString(),
      text: thread.text,
      created_on: thread.created_on,
      bumped_on: thread.bumped_on,
      replies: sanitizedReplies
    };
  }
}

module.exports = ThreadController;

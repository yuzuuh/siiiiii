'use strict';

const { ObjectId } = require('mongodb');

class ReplyController {
  constructor(db) {
    this.db = db;
    this.collection = db.collection('threads');
  }

  async createReply(board, threadId, text, deletePassword) {
    const newReply = {
      _id: new ObjectId(),
      text,
      created_on: new Date(),
      delete_password: deletePassword,
      reported: false
    };

    const result = await this.collection.updateOne(
      { _id: new ObjectId(threadId), board },
      { $push: { replies: newReply }, $set: { bumped_on: new Date() } }
    );

    if (result.matchedCount === 0) return 'thread not found';

    return {
      _id: newReply._id.toString(),
      text: newReply.text,
      created_on: newReply.created_on
    };
  }

  async reportReply(board, threadId, replyId) {
    const result = await this.collection.updateOne(
      { _id: new ObjectId(threadId), board, 'replies._id': new ObjectId(replyId) },
      { $set: { 'replies.$.reported': true } }
    );

    if (result.matchedCount === 0) return 'reply not found';
    return 'success';
  }

  async deleteReply(board, threadId, replyId, deletePassword) {
    const thread = await this.collection.findOne({ _id: new ObjectId(threadId), board });
    if (!thread) return 'thread not found';

    const reply = thread.replies.find(r => r._id.toString() === replyId);
    if (!reply) return 'reply not found';
    if (reply.delete_password !== deletePassword) return 'incorrect password';

    const result = await this.collection.updateOne(
      { _id: new ObjectId(threadId), board, 'replies._id': new ObjectId(replyId) },
      { $set: { 'replies.$.text': '[deleted]' } }
    );

    return result.matchedCount === 1 ? 'success' : 'reply not found';
  }
}

module.exports = ReplyController;

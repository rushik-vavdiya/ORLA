// The sender gets a message twice (API answer and socket), so add it only once
export const addMessage = (messages, message) =>
  messages.some(item => item._id === message._id) ? messages : [...messages, message]

const households = [{
    name: '',
    members: [], // userIds of household members
    rules: '' // string
}]

const users = [{
    // controlled by better-auth with additional fields
    householdId: '', // a string value of household Id user belongs to
    role: '', // admin/user
    rating: Number(), // user rating 0-100, default 50
    rated: [{
        rateduser: '', // userId of a household member that user rated
        ratedAt: '' // rating request date
    }]
}]

const chores = [{
    description: '',
    user: '', // assigned user
    status: '', // pending, completed
    type: '', // weekly, monthly
    deadline: '', // auto calculated on creation, sets to the last day of the current week or current month based on the chore type
    imageurl: '' // added when user completes the chore and uploads an image
}]

const posts = [{
    title: '',
    content: '',
    userId: '',
    createdAt: ''
}]

const comments = [{
    postId: '',
    userId: '',
    content: '',
    createdAt: ''
}]

const rating_requests = [{
    ratedUser: '', // userId being evaluated
    rating: Number(), // 1-10
    message: '',
    status: '' // pending, resolved
}]

const notifications = [{
    userId: '', // who receives the notification
    message: '',
    createdAt: Date(),
    read: '' // true/false
}]
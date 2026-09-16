import path from "node:path";
import { fileURLToPath } from "node:url";
import { ObjectId } from "mongodb";

import { createApplicationIndexes } from "../lib/application-indexes.js";

const CURRENT_FILE = fileURLToPath(import.meta.url);
const PROJECT_DIRECTORY = path.resolve(path.dirname(CURRENT_FILE), "..");
const TEST_PASSWORD = "Roommate123!";

function createObjectId(number) {
    return new ObjectId(String(number).padStart(24, "0"));
}

const ids = {
    households: {
        mapleHouse: createObjectId(101),
        riversideFlat: createObjectId(102),
        gardenStudio: createObjectId(103),
    },
    users: {
        minseo: createObjectId(201),
        alex: createObjectId(202),
        jamie: createObjectId(203),
        priya: createObjectId(204),
        jordan: createObjectId(205),
        casey: createObjectId(206),
    },
    accounts: {
        minseo: createObjectId(301),
        alex: createObjectId(302),
        jamie: createObjectId(303),
        priya: createObjectId(304),
        jordan: createObjectId(305),
        casey: createObjectId(306),
    },
    chores: {
        kitchen: createObjectId(401),
        recycling: createObjectId(402),
        bathroom: createObjectId(403),
        supplies: createObjectId(404),
        livingRoom: createObjectId(405),
        refrigerator: createObjectId(406),
        hallway: createObjectId(407),
        windows: createObjectId(408),
    },
    posts: {
        groceryDelivery: createObjectId(501),
        quietHours: createObjectId(502),
        gameNight: createObjectId(503),
        plumberVisit: createObjectId(504),
        recyclingReminder: createObjectId(505),
        spareKey: createObjectId(506),
        riversideDinner: createObjectId(507),
    },
    comments: {
        groceryAlex: createObjectId(601),
        groceryPriya: createObjectId(602),
        quietHoursJamie: createObjectId(603),
        gameNightMinseo: createObjectId(604),
        plumberAlex: createObjectId(605),
        recyclingJamie: createObjectId(606),
        spareKeyPriya: createObjectId(607),
        riversideCasey: createObjectId(608),
    },
    ratingRequests: {
        alexRatesJamie: createObjectId(701),
        jamieRatesPriya: createObjectId(702),
        priyaRatesAlex: createObjectId(703),
        alexRatesPriya: createObjectId(704),
        caseyRatesJordan: createObjectId(705),
        jordanRatesCasey: createObjectId(706),
    },
    notifications: {
        alexChoreDeadline: createObjectId(801),
        jamieRatingChanged: createObjectId(802),
        jamieRatingApproved: createObjectId(803),
        alexChoreApproved: createObjectId(804),
        jamieChoreDeclined: createObjectId(805),
        minseoReassignment: createObjectId(806),
        minseoRatingPending: createObjectId(807),
        minseoChorePending: createObjectId(808),
        priyaNewPost: createObjectId(809),
        alexNewComment: createObjectId(810),
        jamieMention: createObjectId(811),
        jordanRatingPending: createObjectId(812),
        caseyNewPost: createObjectId(813),
    },
    choreCompletions: {
        kitchenPreviousWeek: createObjectId(901),
    },
    houseUsers: {
        minseoMaple: createObjectId(1001),
        alexMaple: createObjectId(1002),
        jamieMaple: createObjectId(1003),
        priyaMaple: createObjectId(1004),
        jordanRiverside: createObjectId(1005),
        caseyRiverside: createObjectId(1006),
        minseoRiverside: createObjectId(1007),
        minseoGardenStudio: createObjectId(1008),
    },
};

function referenceId(objectId) {
    return objectId.toHexString();
}

function createNotificationSettings(overrides = {}) {
    return {
        choreDeadlines: true,
        ratingChanges: true,
        ratingRequestDecisions: true,
        choreCompletionReviews: true,
        choreReassignmentReminders: true,
        pendingRatingRequests: true,
        pendingChoreCompletions: true,
        newPosts: true,
        newComments: true,
        ...overrides,
    };
}

async function createSeedData() {
    const { hashPassword } = await import("better-auth/crypto");
    const passwordHash = await hashPassword(TEST_PASSWORD);

    const mapleHouseId = referenceId(ids.households.mapleHouse);
    const riversideFlatId = referenceId(ids.households.riversideFlat);
    const gardenStudioId = referenceId(ids.households.gardenStudio);

    const minseoId = referenceId(ids.users.minseo);
    const alexId = referenceId(ids.users.alex);
    const jamieId = referenceId(ids.users.jamie);
    const priyaId = referenceId(ids.users.priya);
    const jordanId = referenceId(ids.users.jordan);
    const caseyId = referenceId(ids.users.casey);

    const households = [
        {
            _id: ids.households.mapleHouse,
            name: "Maple House",
            rules: "Clean shared spaces after use. Keep quiet hours from 10 PM to 7 AM. Tell the household before inviting overnight guests.",
            userId: minseoId,
            choreAssignmentsRotatedAt: {
                weekly: null,
                monthly: null,
            },
        },
        {
            _id: ids.households.riversideFlat,
            name: "Riverside Flat",
            rules: "Take turns buying shared supplies. Lock the balcony door before leaving. Keep the entryway clear.",
            userId: jordanId,
            choreAssignmentsRotatedAt: {
                weekly: null,
                monthly: null,
            },
        },
        {
            _id: ids.households.gardenStudio,
            name: "Garden Studio",
            rules: "Keep the shared entrance clear and close the garden gate.",
            userId: minseoId,
            choreAssignmentsRotatedAt: {
                weekly: null,
                monthly: null,
            },
        },
    ];

    const users = [
        {
            _id: ids.users.minseo,
            name: "Minseo Kim",
            username: "minseo",
            email: "minseo@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-01T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings({
                newPosts: false,
            }),
        },
        {
            _id: ids.users.alex,
            name: "Alex Morgan",
            username: "alex",
            email: "alex@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-02T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings(),
        },
        {
            _id: ids.users.jamie,
            name: "Jamie Lee",
            username: "jamie",
            email: "jamie@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-03T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings({
                choreDeadlines: false,
                newPosts: false,
            }),
        },
        {
            _id: ids.users.priya,
            name: "Priya Shah",
            username: "priya",
            email: "priya@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-04T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings({
                newComments: false,
            }),
        },
        {
            _id: ids.users.jordan,
            name: "Jordan Park",
            username: "jordan",
            email: "jordan@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-05T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings(),
        },
        {
            _id: ids.users.casey,
            name: "Casey Chen",
            username: "casey",
            email: "casey@example.com",
            emailVerified: false,
            image: null,
            createdAt: new Date("2026-08-06T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
            notificationSettings: createNotificationSettings({
                ratingChanges: false,
            }),
        },
    ];

    const houseUsers = [
        {
            _id: ids.houseUsers.minseoMaple,
            householdId: mapleHouseId,
            userId: minseoId,
            participatesAsMember: false,
            rating: 72,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-01T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.alexMaple,
            householdId: mapleHouseId,
            userId: alexId,
            participatesAsMember: true,
            rating: 58,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-02T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.jamieMaple,
            householdId: mapleHouseId,
            userId: jamieId,
            participatesAsMember: true,
            rating: 45,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-03T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.priyaMaple,
            householdId: mapleHouseId,
            userId: priyaId,
            participatesAsMember: true,
            rating: 81,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-04T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.jordanRiverside,
            householdId: riversideFlatId,
            userId: jordanId,
            participatesAsMember: true,
            rating: 67,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-05T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.caseyRiverside,
            householdId: riversideFlatId,
            userId: caseyId,
            participatesAsMember: true,
            rating: 50,
            appliedRatingEvents: [],
            createdAt: new Date("2026-08-06T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.minseoRiverside,
            householdId: riversideFlatId,
            userId: minseoId,
            participatesAsMember: true,
            rating: 50,
            appliedRatingEvents: [],
            createdAt: new Date("2026-09-07T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
        {
            _id: ids.houseUsers.minseoGardenStudio,
            householdId: gardenStudioId,
            userId: minseoId,
            participatesAsMember: true,
            rating: 50,
            appliedRatingEvents: [],
            createdAt: new Date("2026-09-08T09:00:00.000Z"),
            updatedAt: new Date("2026-09-08T09:00:00.000Z"),
        },
    ];

    const accountIds = Object.values(ids.accounts);
    const accounts = users.map((user, index) => ({
        _id: accountIds[index],
        accountId: referenceId(user._id),
        providerId: "credential",
        userId: user._id,
        password: passwordHash,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    }));

    const chores = [
        {
            _id: ids.chores.kitchen,
            householdId: mapleHouseId,
            description: "Clean the kitchen counters and stovetop",
            user: alexId,
            status: "pending",
            type: "weekly",
            deadline: new Date("2026-09-13T23:59:59.999Z"),
            imageurl: "",
        },
        {
            _id: ids.chores.recycling,
            householdId: mapleHouseId,
            description: "Sort and take out the recycling",
            user: jamieId,
            status: "pending_review",
            type: "weekly",
            deadline: new Date("2026-09-13T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/recycling-complete.jpg",
            submittedAt: new Date("2026-09-08T02:45:00.000Z"),
        },
        {
            _id: ids.chores.bathroom,
            householdId: mapleHouseId,
            description: "Deep-clean the shared bathroom",
            user: priyaId,
            status: "completed",
            type: "monthly",
            deadline: new Date("2026-09-30T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/bathroom-complete.jpg",
            submittedAt: new Date("2026-09-01T02:00:00.000Z"),
            completionRating: 9,
            completionReviewMessage: "Excellent work. The bathroom was thoroughly cleaned.",
            reviewedAt: new Date("2026-09-01T04:00:00.000Z"),
            reviewedBy: minseoId,
        },
        {
            _id: ids.chores.supplies,
            householdId: mapleHouseId,
            description: "Check and restock shared cleaning supplies",
            user: jamieId,
            status: "pending",
            type: "monthly",
            deadline: new Date("2026-09-30T23:59:59.999Z"),
            imageurl: "",
        },
        {
            _id: ids.chores.livingRoom,
            householdId: mapleHouseId,
            description: "Vacuum and tidy the living room",
            user: alexId,
            status: "completed",
            type: "weekly",
            deadline: new Date("2026-09-06T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/living-room-complete.jpg",
            submittedAt: new Date("2026-09-06T01:00:00.000Z"),
            completionRating: 8,
            completionReviewMessage: "The living room looks clean and organized.",
            reviewedAt: new Date("2026-09-06T02:00:00.000Z"),
            reviewedBy: minseoId,
        },
        {
            _id: ids.chores.refrigerator,
            householdId: mapleHouseId,
            description: "Discard expired food and wipe refrigerator shelves",
            user: priyaId,
            status: "pending_review",
            type: "monthly",
            deadline: new Date("2026-09-30T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/refrigerator-complete.jpg",
            submittedAt: new Date("2026-09-08T02:50:00.000Z"),
        },
        {
            _id: ids.chores.hallway,
            householdId: riversideFlatId,
            description: "Sweep and mop the hallway",
            user: caseyId,
            status: "pending",
            type: "weekly",
            deadline: new Date("2026-09-13T23:59:59.999Z"),
            imageurl: "",
        },
        {
            _id: ids.chores.windows,
            householdId: riversideFlatId,
            description: "Clean the living-room windows",
            user: jordanId,
            status: "completed",
            type: "monthly",
            deadline: new Date("2026-09-30T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/windows-complete.jpg",
            submittedAt: new Date("2026-09-02T05:00:00.000Z"),
            completionRating: 8,
            completionReviewMessage: "The windows were cleaned well.",
            reviewedAt: new Date("2026-09-02T06:00:00.000Z"),
            reviewedBy: jordanId,
        },
    ];

    const choreCompletionHistory = [
        {
            _id: ids.choreCompletions.kitchenPreviousWeek,
            completionId: "chore-review:seed-kitchen-previous-week",
            householdId: mapleHouseId,
            choreId: referenceId(ids.chores.kitchen),
            description: "Clean the kitchen counters and stovetop",
            userId: priyaId,
            userName: "Priya Shah",
            type: "weekly",
            deadline: new Date("2026-09-07T23:59:59.999Z"),
            imageurl: "https://example.com/mock-uploads/kitchen-complete.jpg",
            submittedAt: new Date("2026-09-08T01:00:00.000Z"),
            completionRating: 9,
            completionReviewMessage: "The counters and stovetop were cleaned thoroughly.",
            reviewedAt: new Date("2026-09-08T02:00:00.000Z"),
            reviewedBy: minseoId,
            reviewedByName: "Minseo Kim",
        },
    ];

    const posts = [
        {
            _id: ids.posts.groceryDelivery,
            householdId: mapleHouseId,
            title: "Grocery delivery on Friday",
            content: "A shared grocery delivery is arriving Friday afternoon. Add anything essential to the list by Thursday evening.",
            userId: minseoId,
            createdAt: new Date("2026-09-08T08:30:00.000Z"),
        },
        {
            _id: ids.posts.quietHours,
            householdId: mapleHouseId,
            title: "Quiet hours reminder",
            content: "Please keep calls and music low after 10 PM this week. I have early meetings each morning.",
            userId: alexId,
            createdAt: new Date("2026-09-07T14:00:00.000Z"),
        },
        {
            _id: ids.posts.gameNight,
            householdId: mapleHouseId,
            title: "Board-game night",
            content: "Would anyone like to have a board-game night in the living room this Saturday?",
            userId: jamieId,
            createdAt: new Date("2026-09-06T11:15:00.000Z"),
        },
        {
            _id: ids.posts.plumberVisit,
            householdId: mapleHouseId,
            title: "Plumber visiting Tuesday",
            content: "The plumber will inspect the kitchen sink on Tuesday between 1 PM and 3 PM.",
            userId: priyaId,
            createdAt: new Date("2026-09-05T07:45:00.000Z"),
        },
        {
            _id: ids.posts.recyclingReminder,
            householdId: mapleHouseId,
            title: "Separate glass recycling",
            content: "The building manager asked us to put glass in the blue container instead of the general recycling bin.",
            userId: minseoId,
            createdAt: new Date("2026-09-04T10:10:00.000Z"),
        },
        {
            _id: ids.posts.spareKey,
            householdId: mapleHouseId,
            title: "Spare key location",
            content: "The spare key has moved to the labeled lockbox. Message me if you need the updated code.",
            userId: alexId,
            createdAt: new Date("2026-09-03T12:20:00.000Z"),
        },
        {
            _id: ids.posts.riversideDinner,
            householdId: riversideFlatId,
            title: "Dinner together this weekend",
            content: "I can cook on Sunday if everyone is free. Let me know about any dietary preferences.",
            userId: jordanId,
            createdAt: new Date("2026-09-08T06:00:00.000Z"),
        },
    ];

    const comments = [
        {
            _id: ids.comments.groceryAlex,
            postId: referenceId(ids.posts.groceryDelivery),
            userId: alexId,
            content: "Please add coffee and oat milk. Thanks, @minseo!",
            createdAt: new Date("2026-09-08T08:45:00.000Z"),
        },
        {
            _id: ids.comments.groceryPriya,
            postId: referenceId(ids.posts.groceryDelivery),
            userId: priyaId,
            content: "I added rice and dish soap to the list.",
            createdAt: new Date("2026-09-08T09:05:00.000Z"),
        },
        {
            _id: ids.comments.quietHoursJamie,
            postId: referenceId(ids.posts.quietHours),
            userId: jamieId,
            content: "Understood. I will use headphones after 10 PM.",
            createdAt: new Date("2026-09-07T14:20:00.000Z"),
        },
        {
            _id: ids.comments.gameNightMinseo,
            postId: referenceId(ids.posts.gameNight),
            userId: minseoId,
            content: "I am in. @priya, can you bring the card game you mentioned?",
            createdAt: new Date("2026-09-06T11:40:00.000Z"),
        },
        {
            _id: ids.comments.plumberAlex,
            postId: referenceId(ids.posts.plumberVisit),
            userId: alexId,
            content: "I will work from home and can let the plumber in.",
            createdAt: new Date("2026-09-05T08:10:00.000Z"),
        },
        {
            _id: ids.comments.recyclingJamie,
            postId: referenceId(ids.posts.recyclingReminder),
            userId: jamieId,
            content: "Thanks for the reminder. I will separate it during this week's chore.",
            createdAt: new Date("2026-09-04T10:25:00.000Z"),
        },
        {
            _id: ids.comments.spareKeyPriya,
            postId: referenceId(ids.posts.spareKey),
            userId: priyaId,
            content: "Could you send me the code privately, @alex?",
            createdAt: new Date("2026-09-03T12:35:00.000Z"),
        },
        {
            _id: ids.comments.riversideCasey,
            postId: referenceId(ids.posts.riversideDinner),
            userId: caseyId,
            content: "Sunday works for me. I do not have any dietary restrictions.",
            createdAt: new Date("2026-09-08T06:20:00.000Z"),
        },
    ];

    const ratingRequests = [
        {
            _id: ids.ratingRequests.alexRatesJamie,
            householdId: mapleHouseId,
            reviewerUserId: alexId,
            ratedUser: jamieId,
            rating: 8,
            message: "Jamie communicated clearly and handled the recycling schedule well.",
            status: "pending",
            createdAt: new Date("2026-09-08T04:00:00.000Z"),
        },
        {
            _id: ids.ratingRequests.jamieRatesPriya,
            householdId: mapleHouseId,
            reviewerUserId: jamieId,
            ratedUser: priyaId,
            rating: 9,
            message: "Priya kept the shared bathroom in excellent condition this month.",
            status: "approved",
            createdAt: new Date("2026-09-01T05:00:00.000Z"),
            reviewedAt: new Date("2026-09-01T06:00:00.000Z"),
            reviewedBy: minseoId,
        },
        {
            _id: ids.ratingRequests.priyaRatesAlex,
            householdId: mapleHouseId,
            reviewerUserId: priyaId,
            ratedUser: alexId,
            rating: 4,
            message: "Several dishes were left in the sink overnight.",
            status: "declined",
            createdAt: new Date("2026-08-25T12:00:00.000Z"),
            reviewedAt: new Date("2026-08-25T14:00:00.000Z"),
            reviewedBy: minseoId,
        },
        {
            _id: ids.ratingRequests.alexRatesPriya,
            householdId: mapleHouseId,
            reviewerUserId: alexId,
            ratedUser: priyaId,
            rating: 10,
            message: "Priya coordinated the plumber visit and kept everyone informed.",
            status: "approved",
            createdAt: new Date("2026-08-30T03:30:00.000Z"),
            reviewedAt: new Date("2026-08-30T05:00:00.000Z"),
            reviewedBy: minseoId,
        },
        {
            _id: ids.ratingRequests.caseyRatesJordan,
            householdId: riversideFlatId,
            reviewerUserId: caseyId,
            ratedUser: jordanId,
            rating: 7,
            message: "Jordan has been reliable about buying shared supplies.",
            status: "pending",
            createdAt: new Date("2026-09-07T02:00:00.000Z"),
        },
        {
            _id: ids.ratingRequests.jordanRatesCasey,
            householdId: riversideFlatId,
            reviewerUserId: jordanId,
            ratedUser: caseyId,
            rating: 8,
            message: "Casey consistently keeps the entryway organized.",
            status: "approved",
            createdAt: new Date("2026-08-29T02:00:00.000Z"),
            reviewedAt: new Date("2026-08-29T04:00:00.000Z"),
            reviewedBy: jordanId,
        },
    ];

    const notifications = [
        {
            _id: ids.notifications.alexChoreDeadline,
            userId: alexId,
            householdId: mapleHouseId,
            type: "chore_deadline",
            message: "Your kitchen cleaning chore is due on September 13.",
            deduplicationKey: `chore-deadline:${referenceId(ids.chores.kitchen)}:2026-09-13T23:59:59.999Z`,
            createdAt: new Date("2026-09-08T01:00:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.jamieRatingChanged,
            userId: jamieId,
            householdId: mapleHouseId,
            type: "rating_changed",
            message: "Your roommate rating has changed to 45.",
            createdAt: new Date("2026-09-07T05:00:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.jamieRatingApproved,
            userId: jamieId,
            householdId: mapleHouseId,
            type: "rating_request_approved",
            message: "Your rating request for Priya was approved by an administrator.",
            createdAt: new Date("2026-09-06T05:00:00.000Z"),
            read: true,
        },
        {
            _id: ids.notifications.alexChoreApproved,
            userId: alexId,
            householdId: mapleHouseId,
            type: "chore_completion_approved",
            message: "Your living-room chore was approved and rated.",
            createdAt: new Date("2026-09-06T02:00:00.000Z"),
            read: true,
        },
        {
            _id: ids.notifications.jamieChoreDeclined,
            userId: jamieId,
            householdId: mapleHouseId,
            type: "chore_completion_declined",
            message: "Your recycling submission needs another photo showing the sorted glass.",
            createdAt: new Date("2026-09-08T03:20:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.minseoReassignment,
            userId: minseoId,
            householdId: mapleHouseId,
            type: "chore_reassignment_reminder",
            message: "Weekly chores need to be reassigned for the next household schedule.",
            deduplicationKey: `chore-reassignment:${mapleHouseId}:weekly:2026-09-07T00:00:00.000Z`,
            createdAt: new Date("2026-09-08T00:30:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.minseoRatingPending,
            userId: minseoId,
            householdId: mapleHouseId,
            type: "rating_request_pending",
            message: "A new roommate rating request is waiting for review.",
            createdAt: new Date("2026-09-08T04:01:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.minseoChorePending,
            userId: minseoId,
            householdId: mapleHouseId,
            type: "chore_completion_pending",
            message: "Two completed chores are waiting for your review.",
            createdAt: new Date("2026-09-08T03:00:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.priyaNewPost,
            userId: priyaId,
            householdId: mapleHouseId,
            type: "new_post",
            message: "Minseo posted: Grocery delivery on Friday.",
            createdAt: new Date("2026-09-08T08:30:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.alexNewComment,
            userId: alexId,
            householdId: mapleHouseId,
            type: "new_comment",
            message: "Priya commented on Grocery delivery on Friday.",
            createdAt: new Date("2026-09-08T09:05:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.jamieMention,
            userId: jamieId,
            householdId: mapleHouseId,
            type: "mention",
            message: "Minseo mentioned you in a notice-board comment.",
            createdAt: new Date("2026-09-08T09:10:00.000Z"),
            read: false,
        },
        {
            _id: ids.notifications.jordanRatingPending,
            userId: jordanId,
            householdId: riversideFlatId,
            type: "rating_request_pending",
            message: "A new roommate rating request is waiting for review.",
            createdAt: new Date("2026-09-07T02:01:00.000Z"),
            read: true,
        },
        {
            _id: ids.notifications.caseyNewPost,
            userId: caseyId,
            householdId: riversideFlatId,
            type: "new_post",
            message: "Jordan posted: Dinner together this weekend.",
            createdAt: new Date("2026-09-08T06:00:00.000Z"),
            read: true,
        },
    ];

    return {
        households,
        house_users: houseUsers,
        user: users,
        account: accounts,
        chores,
        chore_completion_history: choreCompletionHistory,
        posts,
        comments,
        rating_requests: ratingRequests,
        notifications,
    };
}

function loadLocalEnvironment() {
    const environmentFile = path.join(PROJECT_DIRECTORY, ".env.local");

    try {
        process.loadEnvFile(environmentFile);
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
}

async function upsertCollection(database, collectionName, documents) {
    const operations = documents.map((document) => ({
        replaceOne: {
            filter: { _id: document._id },
            replacement: document,
            upsert: true,
        },
    }));

    const result = await database.collection(collectionName).bulkWrite(operations);

    return {
        matched: result.matchedCount,
        modified: result.modifiedCount,
        inserted: result.upsertedCount,
    };
}

async function seedDatabase() {
    loadLocalEnvironment();

    const { closeDb, connectDb, db } = await import("../lib/db.js");

    try {
        await connectDb();

        const seedData = await createSeedData();

        for (const [collectionName, documents] of Object.entries(seedData)) {
            const result = await upsertCollection(
                db,
                collectionName,
                documents,
            );

            console.log(
                `${collectionName}: ${result.inserted} inserted, ${result.modified} modified, ${result.matched} matched`,
            );
        }

        await createApplicationIndexes(db);

        console.log(`Seed data is ready in database "${db.databaseName}".`);
        console.log("Test user emails use the @example.com domain.");
        console.log(`Test password for every seeded user: ${TEST_PASSWORD}`);
    } finally {
        await closeDb();
    }
}

const executedFile = process.argv[1] ? path.resolve(process.argv[1]) : null;

if (executedFile === CURRENT_FILE) {
    seedDatabase().catch((error) => {
        console.error("Database seeding failed:", error);
        process.exitCode = 1;
    });
}

export {
    createSeedData,
    seedDatabase,
};

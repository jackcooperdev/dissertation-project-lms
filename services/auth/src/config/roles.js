const normalPerms = [
    "test:norm"
];

const teacherPerms = [
    ...normalPerms,
    "test:teacher"
];

const adminPerms = [
    ...normalPerms,
    ...teacherPerms,
    "test:admin",
    "promote:user"
]

const rolesConfig = {
    student: {
        permissions: [
            ...normalPerms
        ]
    },
    teacher: {
        permissions: [
            ...teacherPerms
        ]
    },
    admin: {
        permissions: [
            ...adminPerms
        ]
    }
}

module.exports = {rolesConfig}


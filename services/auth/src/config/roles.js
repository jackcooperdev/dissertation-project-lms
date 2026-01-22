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
console.log('ROLES LOADED')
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


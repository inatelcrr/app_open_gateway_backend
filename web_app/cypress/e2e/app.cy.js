describe('Todo App E2E Tests', () => {
  it('should load the sign in screen', () => {
    cy.visit('/')
    cy.contains('Sign in', { timeout: 10000 })
  })

  it('should display sign in form', () => {
    cy.visit('/')
    cy.get('input[name="username"], input[type="email"]', { timeout: 10000 }).should('be.visible')
  })
})
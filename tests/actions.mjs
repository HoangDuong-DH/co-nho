export async function clickAction(page,cmd){
 const active=page.locator('[data-a="'+cmd+'"]:visible').first()
 if(['flip','pause','archive','settings','inspect'].includes(cmd)&&!await active.isVisible())
  await page.locator('[data-a=more]:visible').click()
 await active.click()
}

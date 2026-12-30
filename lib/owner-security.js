function isOwnerRecord(ownerRecord, decodedToken) {
  return Boolean(
    ownerRecord &&
    ownerRecord.status === "active" &&
    decodedToken &&
    ownerRecord.uid === decodedToken.uid &&
    decodedToken.owner === true
  );
}

module.exports = { isOwnerRecord };

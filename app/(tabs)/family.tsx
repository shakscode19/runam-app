// app/(tabs)/family.tsx
import { arrayUnion, collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { FC, useEffect, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { auth, db } from "../../firebase";

const FamilyScreen: FC<any> = () => {
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const userId = auth.currentUser?.uid;

  useEffect(() => {
    if (!userId) return;

    const fetchFamily = async () => {
      try {
        const familySnap = await getDocs(collection(db, "families"));
        const members: any[] = [];
        familySnap.forEach((docSnap) => {
          if (docSnap.id !== userId)
            members.push({ id: docSnap.id, ...docSnap.data() });
        });
        setFamilyMembers(members);
      } catch (e: any) {
        Alert.alert("Error fetching family members", e.message);
      }
    };

    fetchFamily();
  }, [userId]);

  const addMember = async (memberId: string) => {
    if (!userId || userId === memberId) return;

    try {
      const familyRef = doc(db, "families", memberId);
      await updateDoc(familyRef, { followers: arrayUnion(userId) });
      Alert.alert("Added to family!");
      setFamilyMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? { ...m, followers: [...(m.followers || []), userId] }
            : m
        )
      );
    } catch (e: any) {
      Alert.alert("Failed to add member", e.message);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-900 p-4">
      <Text className="text-3xl font-bold text-white mb-6">Family Members</Text>

      {familyMembers.map((member) => (
        <View
          key={member.id}
          className="bg-gray-800/80 rounded-2xl p-4 mb-4 flex-row justify-between items-center"
        >
          <Text className="text-white font-bold">{member.id}</Text>

          {!member.followers?.includes(userId) && (
            <TouchableOpacity
              onPress={() => addMember(member.id)}
              className="bg-blue-600 py-2 px-4 rounded-full"
            >
              <Text className="text-white font-bold text-center">Add</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );
};

export default FamilyScreen;
